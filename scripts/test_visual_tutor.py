"""Local-only contract checks for visual_tutor; the OpenAI connection is mocked."""

import http.client
import json
import tempfile
import threading
import unittest
from pathlib import Path
from unittest.mock import patch

import visual_tutor as tutor


QUESTION = {
    "modelId": "embolism", "severity": 70, "selection": "It rises as perfusion falls",
    "question": "What happens to regional V/Q?",
    "vignette": "A clot cuts perfusion to a ventilated segment. What happens to local V/Q?",
}


class TutorTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        root = Path(cls.temp.name)
        (root / "index.html").write_text("<title>Test trainer</title>")
        cls.server = tutor.make_server(0, root, "test-key", "test-model")
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()
        cls.temp.cleanup()

    def request(self, method, path, body=None, **headers):
        connection = http.client.HTTPConnection("127.0.0.1", self.server.server_port, timeout=3)
        try:
            connection.request(method, path, json.dumps(body) if body is not None else None, headers)
            response = connection.getresponse()
            return response.status, response.read()
        finally:
            connection.close()

    def post(self, data, **changes):
        headers = {"Origin": f"http://127.0.0.1:{self.server.server_port}", "Content-Type": "application/json"}
        return self.request("POST", tutor.ROUTE, data, **{**headers, **changes})

    def test_serves_only_listed_assets_and_local_hosts(self):
        self.assertIn(b"Test trainer", self.request("GET", "/")[1])
        self.assertEqual(self.request("GET", "/data/progress/main.json")[0], 404)
        self.assertEqual(self.request("GET", "/assets/../index.html")[0], 404)
        self.assertEqual(self.request("GET", "/", Host="example.org")[0], 403)

    @patch.object(tutor, "ask_openai")
    def test_status_and_invalid_requests_never_generate(self, ask):
        self.assertEqual(json.loads(self.request("GET", tutor.ROUTE)[1]), {"available": True})
        self.assertEqual(self.post(QUESTION, Origin="https://example.org")[0], 403)
        self.assertEqual(self.post(QUESTION, **{"Content-Type": "text/plain"})[0], 415)
        self.assertEqual(self.post(dict(QUESTION, severity=True))[0], 400)
        self.assertEqual(self.post(dict(QUESTION, severity=101))[0], 400)
        self.assertEqual(self.post(dict(QUESTION, stage="unknown"))[0], 400)
        self.assertEqual(self.post(dict(QUESTION, vignette="x" * 1201))[0], 400)
        self.assertEqual(self.post(dict(QUESTION, question="a" * 9000))[0], 413)
        with patch.object(self.server, "api_key", ""):
            self.assertEqual(json.loads(self.request("GET", tutor.ROUTE)[1]), {"available": False})
            self.assertEqual(self.post(QUESTION)[0], 503)
        ask.assert_not_called()

    @patch.object(tutor.http.client, "HTTPSConnection")
    def test_response_api_from_browser_request(self, https):
        provider = https.return_value
        response = provider.getresponse.return_value
        response.status = 200
        response.read.return_value = json.dumps({
            "status": "completed",
            "output": [{"type": "message", "content": [{"type": "output_text", "text": "Study answer"}]}],
        }).encode()
        status, body = self.post(dict(QUESTION, privateProgress="ignored"))
        self.assertEqual((status, json.loads(body)), (200, {"answer": "Study answer"}))
        method, path, payload, headers = provider.request.call_args.args
        self.assertEqual((method, path), ("POST", "/v1/responses"))
        self.assertEqual(headers["Authorization"], "Bearer test-key")
        payload = json.loads(payload)
        self.assertEqual(payload["model"], "test-model")
        self.assertIs(payload["store"], False)
        context = json.loads(payload["input"])
        self.assertEqual(context["learner_question"], QUESTION["question"])
        self.assertEqual(context["stage"], "mechanism")
        self.assertEqual(context["vignette"], QUESTION["vignette"])
        self.assertEqual(set(context), {
            "scene", "stage", "vignette", "model_setting", "learner_prediction", "learner_question",
        })
        provider.close.assert_called_once()

    def test_optional_stage_and_case_context(self):
        stem = "Confirmed PE with normal right ventricular function. What treatment now?"
        context = tutor.parse_context(dict(QUESTION, stage="decision", vignette=stem))
        self.assertEqual((context["stage"], context["vignette"]), ("decision", stem))
        minimal = tutor.parse_context({"modelId": "embolism", "severity": 70, "question": "Explain."})
        self.assertEqual((minimal["stage"], minimal["vignette"]), ("mechanism", ""))

    @patch.object(tutor.http.client, "HTTPSConnection")
    def test_provider_error_then_retry(self, https):
        response = https.return_value.getresponse.return_value
        response.status = 401
        self.assertEqual(self.post(QUESTION)[0], 502)
        response.status = 429
        self.assertEqual(self.post(QUESTION)[0], 429)


if __name__ == "__main__":
    unittest.main()
