"""Serve only the public tree at its production path for a local, short-lived test."""

from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import tempfile
import threading

PAGES = Path(__file__).resolve().parent.parent / "pages"


class Server(ThreadingHTTPServer):
    request_queue_size = 128


class Files(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass

    def send_head(self):
        if ".git" in Path(self.translate_path(self.path)).parts:
            self.send_error(404)
            return
        return super().send_head()


@contextmanager
def serve(pages=PAGES, port=0):
    with tempfile.TemporaryDirectory() as tmp:
        (Path(tmp) / "vr_worlds").symlink_to(Path(pages).resolve(), target_is_directory=True)
        with Server(("127.0.0.1", port), partial(Files, directory=tmp)) as server:
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                yield f"http://127.0.0.1:{server.server_port}/vr_worlds/"
            finally:
                server.shutdown()
                thread.join()


if __name__ == "__main__":
    import sys

    try:
        with serve(port=int(sys.argv[1]) if len(sys.argv) > 1 else 0) as url:
            print(url, flush=True)
            threading.Event().wait()
    except KeyboardInterrupt:
        pass
