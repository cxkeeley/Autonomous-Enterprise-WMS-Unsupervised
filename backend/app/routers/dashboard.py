from datetime import date, timedelta
from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func as sa_func

from app.database import get_db
from app.models.inventory import Inventory
from app.models.item import Item
from app.models.location import Location
from app.models.shipment import Shipment
from app.models.user import User
from app.schemas.dashboard import ExpiringSoonItem, DashboardSummary
from app.core.deps import get_current_user
from app.core.config import settings

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=DashboardSummary)
def get_summary(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    today = date.today()
    expiring_soon_date = today + timedelta(days=settings.EXPIRING_SOON_DAYS)

    total_items = db.query(Item).count()
    total_locations = db.query(Location).count()
    raw_count = db.query(Inventory).filter(Inventory.status == "raw").count()
    wip_count = db.query(Inventory).filter(Inventory.status == "wip").count()
    finished_count = db.query(Inventory).filter(Inventory.status == "finished").count()
    pending_shipments = (
        db.query(Shipment).filter(Shipment.status == "pending").count()
    )

    total_qty = db.query(Inventory).with_entities(
        sa_func.coalesce(sa_func.sum(Inventory.quantity), 0)
    ).scalar()

    expiring_count = (
        db.query(Inventory)
        .filter(
            Inventory.expiration_date.isnot(None),
            Inventory.expiration_date <= expiring_soon_date,
            Inventory.expiration_date >= today,
            Inventory.quantity > 0,
        )
        .count()
    )

    return DashboardSummary(
        total_items=total_items,
        total_inventory_quantity=float(total_qty or 0),
        total_locations=total_locations,
        raw_count=raw_count,
        wip_count=wip_count,
        finished_count=finished_count,
        expiring_soon_count=expiring_count,
        pending_shipments=pending_shipments,
    )


@router.get("/expiring-soon", response_model=List[ExpiringSoonItem])
def get_expiring_soon(
    days: int = 0,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    threshold = days if days > 0 else settings.EXPIRING_SOON_DAYS
    today = date.today()
    cutoff = today + timedelta(days=threshold)

    records = (
        db.query(Inventory)
        .filter(
            Inventory.expiration_date.isnot(None),
            Inventory.expiration_date <= cutoff,
            Inventory.expiration_date >= today,
            Inventory.quantity > 0,
        )
        .order_by(Inventory.expiration_date.asc())
        .all()
    )

    results = []
    for inv in records:
        item = db.query(Item).filter(Item.id == inv.item_id).first()
        loc = db.query(Location).filter(Location.id == inv.location_id).first()
        loc_path = f"{loc.aisle}-{loc.rack}-{loc.shelf}" if loc else ""
        days_remaining = (inv.expiration_date - today).days if inv.expiration_date else 0
        results.append(
            ExpiringSoonItem(
                inventory_id=inv.id,
                item_name=item.name if item else "",
                item_sku=item.sku if item else "",
                quantity=inv.quantity,
                lot_number=inv.lot_number,
                expiration_date=str(inv.expiration_date),
                location_path=loc_path,
                days_remaining=days_remaining,
            )
        )
    return results
