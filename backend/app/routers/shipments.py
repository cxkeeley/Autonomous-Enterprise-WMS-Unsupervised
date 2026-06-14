from datetime import date, datetime, timezone
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.inventory import Inventory
from app.models.item import Item
from app.models.location import Location
from app.models.shipment import Shipment, ShipmentItem
from app.models.transaction import Transaction
from app.models.user import User
from app.schemas.shipment import (
    ShipmentCreate,
    ShipmentResponse,
    ShipmentItemResponse,
    NextOutItem,
)
from app.core.deps import get_current_user
from app.core.config import settings

router = APIRouter(prefix="/shipments", tags=["Shipments"])


@router.get("/next-out", response_model=List[NextOutItem])
def get_next_out(
    item_id: int = 0,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """FIFO by expiration date: returns items that should ship first."""
    query = (
        db.query(Inventory)
        .filter(Inventory.quantity > 0, Inventory.status == "finished")
    )
    if item_id:
        query = query.filter(Inventory.item_id == item_id)

    records = query.order_by(
        Inventory.expiration_date.asc().nullsfirst(),
        Inventory.received_date.asc(),
    ).all()

    today = date.today()
    results = []
    for inv in records:
        item = db.query(Item).filter(Item.id == inv.item_id).first()
        loc = db.query(Location).filter(Location.id == inv.location_id).first()
        loc_path = f"{loc.aisle}-{loc.rack}-{loc.shelf}" if loc else ""
        days_left = None
        if inv.expiration_date:
            days_left = (inv.expiration_date - today).days
        results.append(
            NextOutItem(
                inventory_id=inv.id,
                item_id=inv.item_id,
                item_name=item.name if item else "",
                item_sku=item.sku if item else "",
                quantity=inv.quantity,
                lot_number=inv.lot_number,
                expiration_date=str(inv.expiration_date) if inv.expiration_date else None,
                location_path=loc_path,
                days_until_expiry=days_left,
            )
        )
    return results


@router.get("", response_model=List[ShipmentResponse])
def list_shipments(
    status: str = "",
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = db.query(Shipment)
    if status:
        query = query.filter(Shipment.status == status)
    shipments = query.order_by(Shipment.created_at.desc()).all()

    result = []
    for s in shipments:
        items = []
        for si in s.items:
            inv = db.query(Inventory).filter(Inventory.id == si.inventory_id).first()
            item = db.query(Item).filter(Item.id == inv.item_id).first() if inv else None
            items.append(
                ShipmentItemResponse(
                    id=si.id,
                    inventory_id=si.inventory_id,
                    quantity=si.quantity,
                    item_name=item.name if item else "",
                    item_sku=item.sku if item else "",
                    lot_number=inv.lot_number if inv else "",
                    expiration_date=str(inv.expiration_date) if inv and inv.expiration_date else "",
                )
            )
        result.append(
            ShipmentResponse(
                id=s.id,
                order_reference=s.order_reference,
                status=s.status,
                notes=s.notes,
                created_at=s.created_at,
                shipped_at=s.shipped_at,
                items=items,
            )
        )
    return result


@router.post("", response_model=ShipmentResponse, status_code=status.HTTP_201_CREATED)
def create_shipment(
    data: ShipmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    shipment = Shipment(
        order_reference=data.order_reference,
        notes=data.notes,
    )
    db.add(shipment)
    db.flush()

    for si in data.items:
        inv = db.query(Inventory).filter(Inventory.id == si.inventory_id).first()
        if not inv:
            raise HTTPException(
                status_code=404,
                detail=f"Inventory record {si.inventory_id} not found",
            )
        if si.quantity > inv.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Not enough stock for inventory {si.inventory_id}: have {inv.quantity}, need {si.quantity}",
            )

        inv.quantity -= si.quantity
        si_record = ShipmentItem(
            shipment_id=shipment.id,
            inventory_id=si.inventory_id,
            quantity=si.quantity,
        )
        db.add(si_record)

        txn = Transaction(
            inventory_id=inv.id,
            item_id=inv.item_id,
            transaction_type="out",
            quantity=si.quantity,
            from_location_id=inv.location_id,
            user_id=current_user.id,
            reference=f"Shipment #{shipment.id}",
        )
        db.add(txn)

    db.commit()
    db.refresh(shipment)
    return list_shipments(db=db, _=current_user)[0]


@router.post("/{shipment_id}/ship", response_model=ShipmentResponse)
def mark_shipped(
    shipment_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    shipment = db.query(Shipment).filter(Shipment.id == shipment_id).first()
    if not shipment:
        raise HTTPException(status_code=404, detail="Shipment not found")
    shipment.status = "shipped"
    shipment.shipped_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(shipment)
    return list_shipments(db=db, _=_)[0]
