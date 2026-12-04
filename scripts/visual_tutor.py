"""Serve the Step 3 trainer on loopback with an optional OpenAI study tutor."""

import argparse
import http.client
import json
import os
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path



ROOT = Path(__file__).resolve().parents[1]
ROUTE = "/api/visual-tutor"
ASSETS = {
    "/": "index.html",
    "/LICENSE": "LICENSE",
    "/assets/reef-study.webp": "assets/reef-study.webp",
    "/assets/practice-bank.js": "assets/practice-bank.js",
    "/index.html": "index.html",
    "/assets/visual-lab.css": "assets/visual-lab.css",
    "/assets/visual-lab.js": "assets/visual-lab.js",
    "/assets/visual-lessons.js": "assets/visual-lessons.js",
    "/assets/visual-model.js": "assets/visual-model.js",
}
MIME = {".webp": "image/webp", ".html": "text/html", ".css": "text/css", ".js": "text/javascript"}
SCENES = {
    "insulin-dka": "Greater insulin action shifts potassium from extracellular fluid into muscle cells.",
    "insulin-basal": "Greater basal insulin action suppresses lipolysis and hepatic ketone release during fasting.",
    "insulin-meal": "Greater mealtime insulin action increases GLUT4-mediated glucose uptake into muscle.",
    "coronary": "Increasing the slider increases coronary artery obstruction by a thrombus.",
    "embolism": "Increasing the slider increases obstruction of one pulmonary arterial branch.",
    "airway": "Increasing the slider increases bronchial smooth muscle tone, narrowing the airway.",
}
INSTRUCTIONS = (
    "Tutor a USMLE Step 3 learner using an educational 3D schematic. Answer the "
    "learner's question in plain text in at most 100 words. Connect one visible "
    "mechanism to exam reasoning. If helpful, end with a question the learner can "
    "answer by manipulating the model. The control (0 to 100) is qualitative. "
    "Do not infer precise physiologic values or patient outcomes from it. "
    "Restrict the discussion to simulated cases. Use only the provided context, "
    "and acknowledge when information needed to decide an answer is missing."
)


class TutorError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def parse_context(body):
    if not isinstance(body, dict):
        raise TutorError(400, "Expected a JSON object.")
    scene = body.get("modelId")
    level = body.get("severity")
    if not isinstance(scene, str) or scene not in SCENES:
        raise TutorError(400, "Choose a model from the lab.")
    stage = body.get("stage", "mechanism")
    if stage not in ("mechanism", "decision"):
        raise TutorError(400, "Choose a mechanism or clinical decision question.")
    vignette = body.get("vignette", "")
    if not isinstance(vignette, str) or len(vignette) > 1200:
        raise TutorError(400, "The active study vignette must be text of up to 1200 characters.")
    if type(level) not in (int, float) or not 0 <= level <= 100:
        raise TutorError(400, "Choose a model setting between 0 and 100.")
    question = body.get("question")
    prediction = body.get("selection", "")
    if not isinstance(question, str) or not 1 <= len(question.strip()) <= 600:
        raise TutorError(400, "Enter a question of up to 600 characters.")
    if not isinstance(prediction, str) or len(prediction) > 300:
        raise TutorError(400, "The selected prediction is too long.")
    return {
        "scene": SCENES[scene],
        "stage": stage,
        "vignette": vignette.strip(),
        "model_setting": level,
        "learner_prediction": prediction.strip(),
        "learner_question": question.strip(),
    }


def ask_openai(context, api_key, model):
    payload = json.dumps({
        "model": model,
        "instructions": INSTRUCTIONS,
        "input": json.dumps(context),
        "store": False,
        "max_output_tokens": 500,
    }).encode()
    connection = http.client.HTTPSConnection("api.openai.com", timeout=30)
    try:
        connection.request("POST", "/v1/responses", payload, {
            "Content-Type": "application/json", "Authorization": "Bearer " + api_key,
        })
        response = connection.getresponse()
        if response.status in (401, 403):
            raise TutorError(502, "OpenAI rejected access. Check the launcher's API key and model access.")
        if response.status == 429:
            raise TutorError(429, "OpenAI reported a usage limit. Check your API quota or try again later.")
        if response.status != 200:
            raise TutorError(502, "OpenAI could not answer. Check the configured model or try again later.")
        raw = response.read(128 * 1024 + 1)
        if len(raw) > 128 * 1024:
            raise TutorError(502, "OpenAI returned a response that was too large.")
        result = json.loads(raw)
    except (OSError, http.client.HTTPException, ValueError):
        raise TutorError(502, "Could not read a response from OpenAI. Check the connection and try again.") from None
    finally:
        connection.close()
    if not isinstance(result, dict) or result.get("status") != "completed":
        raise TutorError(502, "OpenAI did not finish the answer. Try a shorter question.")
    output = result.get("output")
    if isinstance(output, list):
        parts = []
        for item in output:
            if not isinstance(item, dict) or item.get("type") != "message":
                continue
            content = item.get("content")
            if not isinstance(content, list):
                continue
            for part in content:
                if not isinstance(part, dict):
                    continue
                for kind, field in (("output_text", "text"), ("refusal", "refusal")):
                    if part.get("type") == kind and isinstance(part.get(field), str):
                        parts.append(part[field].strip())
        answer = "\n\n".join(filter(None, parts))
        if answer:
            return answer
    raise TutorError(502, "OpenAI returned no answer text. Please try again.")


class TutorHandler(BaseHTTPRequestHandler):
    timeout = 10

    def log_message(self, *args):
        pass  # Keep study and request details out of terminal logs.

    def send_content(self, status, content_type, data):
        self.send_response(status)
        self.send_header("Content-Type", content_type + "; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "SAMEORIGIN")
        self.end_headers()
        self.wfile.write(data)

    def json_reply(self, status, obj):
        self.send_content(status, "application/json", json.dumps(obj).encode())

    def local_request(self, require_origin=False):
        host = self.headers.get("Host", "")
        if host not in self.server.hosts:
            self.json_reply(403, {"error": "Open the trainer using the launcher's local address."})
            return False
        origin = self.headers.get("Origin")
        if (require_origin or origin is not None) and origin != "http://" + host:
            self.json_reply(403, {"error": "Open the tutor from the same local trainer page."})
            return False
        return True

    def do_GET(self):
        if not self.local_request():
            return
        path = self.path.partition("?")[0]
        if path == ROUTE:
            self.json_reply(200, {"available": bool(self.server.api_key)})
            return
        filename = ASSETS.get(path)
        if filename:
            asset = self.server.root / filename
            try:
                data = asset.read_bytes()
            except OSError:
                pass
            else:
                self.send_content(200, MIME.get(asset.suffix, "text/plain"), data)
                return
        self.json_reply(404, {"error": "Page not found."})

    def do_POST(self):
        if not self.local_request(require_origin=True):
            return
        if self.path != ROUTE:
            self.json_reply(404, {"error": "Page not found."})
            return
        try:
            if self.headers.get_content_type() != "application/json":
                raise TutorError(415, "Send the question as JSON.")
            length = self.headers.get("Content-Length", "")
            if not length.isascii() or not length.isdigit() or len(length) > 4 or not 0 < int(length) <= 8192:
                raise TutorError(413, "The question request is empty or too large.")
            try:
                context = parse_context(json.loads(self.rfile.read(int(length))))
            except (ValueError, RecursionError):
                raise TutorError(400, "The request contains invalid JSON.") from None
            if not self.server.api_key:
                raise TutorError(503, "Set OPENAI_API_KEY in the launcher's environment and restart it.")
            if not self.server.generation.acquire(blocking=False):
                raise TutorError(429, "A tutor question is already running. Wait for that answer.")
            try:
                answer = ask_openai(context, self.server.api_key, self.server.model)
            finally:
                self.server.generation.release()
        except TutorError as error:
            self.json_reply(error.status, {"error": str(error)})
            return
        self.json_reply(200, {"answer": answer})


def make_server(port, root, api_key, model):
    server = ThreadingHTTPServer(("127.0.0.1", port), TutorHandler)
    port = server.server_port
    server.hosts = {f"127.0.0.1:{port}", f"localhost:{port}"}
    if port == 80:
        server.hosts.update({"127.0.0.1", "localhost"})
    server.root = root
    server.api_key = api_key
    server.model = model
    server.generation = threading.BoundedSemaphore(1)
    return server


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8780)
    parser.add_argument("--open-browser", action="store_true", help="open the trainer in your default browser")
    args = parser.parse_args()
    if not 0 <= args.port <= 65535:
        parser.error("The port must be between 0 and 65535.")
    key = os.environ.get("OPENAI_API_KEY", "").strip()
    model = os.environ.get("OPENAI_MODEL", "").strip() or "gpt-4.1-mini"
    try:
        server = make_server(args.port, ROOT, key, model)
    except OSError as error:
        parser.exit(1, f"Could not start the local trainer ({error}). Try --port with a different number.\n")
    with server:
        print(f"Open http://127.0.0.1:{server.server_port}/ and choose the 3D lab.", flush=True)
        print(f"GPT tutor uses {model}." if key else "Offline lessons are available. Set OPENAI_API_KEY to enable GPT.", flush=True)
        if args.open_browser:
            import webbrowser
            webbrowser.open(f"http://127.0.0.1:{server.server_port}/#visual")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
