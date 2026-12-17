from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import admin, auth, learning, trainer
from app.core.config import get_settings
from app.core.errors import error_body, install_error_handlers

SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}


def create_app() -> FastAPI:
    s = get_settings()
    app = FastAPI(
        title="Microsoft 365 Interactive Training Academy API",
        description="Independent educational project. Not affiliated with or endorsed by Microsoft.",
        version="1.0.0", docs_url="/api/docs", openapi_url="/api/openapi.json", redoc_url=None,
    )
    app.add_middleware(
        CORSMiddleware, allow_origins=s.cors_list, allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"], allow_headers=["Content-Type", "X-Requested-With"],
    )

    @app.middleware("http")
    async def protect(request: Request, call_next):
        # CSRF defence in depth on top of SameSite=Lax cookies: state-changing calls must carry a custom header,
        # which a cross-site form or image tag cannot send.
        if request.method not in SAFE_METHODS and request.url.path.startswith("/api") and request.headers.get("x-requested-with") != "XMLHttpRequest":
            return JSONResponse(error_body("csrf", "Missing X-Requested-With header."), status_code=403)
        resp = await call_next(request)
        resp.headers["X-Content-Type-Options"] = "nosniff"
        resp.headers["X-Frame-Options"] = "DENY"
        resp.headers["Referrer-Policy"] = "same-origin"
        if request.url.path.startswith("/api") and not request.url.path.startswith("/api/docs"):
            resp.headers["Cache-Control"] = "no-store"
        return resp

    install_error_handlers(app)
    for r in (auth.router, learning.router, trainer.router, admin.router):
        app.include_router(r, prefix="/api")

    @app.get("/api/health", tags=["system"])
    def health():
        return {"status": "ok"}

    return app


app = create_app()
