"""Serve the frontend with the fixture API or the live backend."""

import argparse
import os
from pathlib import Path
from urllib.parse import urlparse

import uvicorn
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

ROOT = Path(__file__).resolve().parent


def _register_sim_proxy(app: FastAPI, sim_base: str) -> None:
    """Proxy /sim, static simulation assets, and /sim/v1/* to the local Java simulator."""
    import httpx

    base = sim_base.rstrip("/")
    parsed = urlparse(base)
    loopback_host = parsed.netloc
    loopback_origin = f"{parsed.scheme}://{parsed.netloc}"

    async def forward(request: Request, target_path: str) -> Response:
        url = f"{base}{target_path}"
        if request.url.query:
            url = f"{url}?{request.url.query}"
        headers = {"Host": loopback_host}
        if "origin" in request.headers:
            headers["Origin"] = loopback_origin
        for name in ("content-type", "x-imdad-simulation", "accept"):
            if name in request.headers:
                headers[name] = request.headers[name]
        body = await request.body() if request.method == "POST" else None
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                upstream = await client.request(request.method, url, headers=headers, content=body)
        except httpx.RequestError:
            return Response(content=b'{"code":"UNAVAILABLE","message":"Simulation engine starting or unavailable","diagnostics":[]}', status_code=503, media_type="application/json")
        resp_headers = {}
        for h in ("content-type", "content-disposition", "cache-control", "retry-after"):
            if h in upstream.headers:
                resp_headers[h] = upstream.headers[h]
        return Response(content=upstream.content, status_code=upstream.status_code, headers=resp_headers)

    @app.api_route("/sim", methods=["GET", "HEAD"])
    @app.api_route("/sim/", methods=["GET", "HEAD"])
    async def sim_index(request: Request) -> Response:
        return await forward(request, "/")

    @app.api_route("/sim.css", methods=["GET", "HEAD"])
    async def sim_css(request: Request) -> Response:
        return await forward(request, "/sim.css")

    @app.api_route("/sim.js", methods=["GET", "HEAD"])
    async def sim_js(request: Request) -> Response:
        return await forward(request, "/sim.js")

    @app.api_route("/fonts/{font_path:path}", methods=["GET", "HEAD"])
    async def sim_fonts(request: Request, font_path: str) -> Response:
        return await forward(request, f"/fonts/{font_path}")

    @app.api_route("/sim/v1/{api_path:path}", methods=["GET", "HEAD", "POST"])
    async def sim_api(request: Request, api_path: str) -> Response:
        return await forward(request, f"/sim/v1/{api_path}")


def create_app(live: bool = False, api_only: bool = False) -> FastAPI:
    if live:
        from backend.api import router
        from backend.config import load_env_once

        load_env_once()
    else:
        from mock.api import router

    app = FastAPI(title="Imdad")
    origins = [
        value.strip().rstrip("/")
        for value in os.getenv("IMDAD_FRONTEND_ORIGINS", "").split(",")
        if live and value.strip()
    ]
    app.state.frontend_origins = origins
    if origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=origins,
            allow_methods=["GET", "POST"],
            allow_headers=["Authorization", "Content-Type"],
        )

    @app.middleware("http")
    async def api_cache_policy(request: Request, call_next):
        response = await call_next(request)
        if request.url.path.startswith("/api/v1/"):
            response.headers["Cache-Control"] = "no-store"
        return response

    app.include_router(router)
    sim_proxy_url = os.getenv("IMDAD_SIM_PROXY_URL", "").strip()
    if sim_proxy_url:
        _register_sim_proxy(app, sim_proxy_url)
    if not (api_only or (live and os.getenv("IMDAD_API_ONLY") == "1")):
        app.mount("/", StaticFiles(directory=ROOT / "web", html=True))
    return app


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="Use backend/api.py")
    parser.add_argument("--api-only", action="store_true", help="Skip static frontend hosting")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--host", default="127.0.0.1")
    args = parser.parse_args()
    if args.host not in {"127.0.0.1", "localhost", "::1"} and not args.live:
        parser.error("The fixture runs on loopback because it uses stock credentials.")
    uvicorn.run(
        create_app(args.live, args.api_only),
        host=args.host,
        port=args.port,
        access_log=not args.live,
    )

