"""Frontend routes — serves HTML pages via Jinja2 templates."""

from fastapi import APIRouter, Request
from fastapi.templating import Jinja2Templates

router = APIRouter()
templates = Jinja2Templates(directory="templates")


@router.get("/")
async def index(request: Request):
    from fastapi.responses import RedirectResponse
    return RedirectResponse(url="/dashboard")


@router.get("/dashboard")
async def dashboard(request: Request):
    return templates.TemplateResponse(request, "dashboard.html")


@router.get("/forecast")
async def forecast_page(request: Request):
    return templates.TemplateResponse(request, "forecast.html")


@router.get("/crops")
async def crops_page(request: Request):
    return templates.TemplateResponse(request, "crops.html")
