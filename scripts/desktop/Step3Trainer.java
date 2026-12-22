import java.awt.Desktop;
import java.io.*;
import java.nio.file.*;
import javax.swing.JOptionPane;

public final class Step3Trainer {
    public static void main(String[] args) {
        try {
            // Keep the same file URL between releases for browser-local progress.
            Path home = Paths.get(System.getProperty("user.home"), ".step3-trainer-public");
            Files.createDirectories(home);
            Path page = home.resolve("index.html");
            Path temp = Files.createTempFile(home, "trainer-", ".html");
            try {
                try (InputStream in = Step3Trainer.class.getResourceAsStream("/trainer.html")) {
                    if (in == null) throw new IOException("Missing bundled trainer");
                    Files.copy(in, temp, StandardCopyOption.REPLACE_EXISTING);
                }
                try {
                    Files.move(temp, page, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
                } catch (AtomicMoveNotSupportedException e) {
                    Files.move(temp, page, StandardCopyOption.REPLACE_EXISTING);
                }
            } finally {
                Files.deleteIfExists(temp);
            }
            if (args.length == 1 && args[0].equals("--extract-only")) {
                System.out.println(page);
                return;
            }
            Desktop.getDesktop().browse(page.toUri());
        } catch (Exception e) {
            String message = "Could not launch Step 3 Trainer. Open the standalone HTML download in your browser.\n" + e;
            System.err.println(message);
            if (!java.awt.GraphicsEnvironment.isHeadless())
                JOptionPane.showMessageDialog(null, message, "Step 3 Trainer", JOptionPane.ERROR_MESSAGE);
            System.exit(1);
        }
    }
}
