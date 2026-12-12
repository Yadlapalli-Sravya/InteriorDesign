"""Entry point to start the InteriorForge AI FastAPI server."""

from __future__ import annotations

import os
import uvicorn


def main() -> None:
    host = os.getenv("HOST", "127.0.0.1")
    port = int(os.getenv("PORT", "8000"))
    print(f"\n  InteriorForge AI Studio is starting...")
    print(f"  Open in browser: http://localhost:{port}  (or http://127.0.0.1:{port})\n")
    uvicorn.run(
        "backend.main:app",
        host=host,
        port=port,
        reload=os.getenv("UVICORN_RELOAD", "false").lower() == "true",
    )


if __name__ == "__main__":
    main()
