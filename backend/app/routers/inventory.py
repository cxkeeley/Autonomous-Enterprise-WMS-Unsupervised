from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.inventory import Inventory
from app.models.item import Item
from app.models.location import Location
from app.models.transaction import Transaction
from app.models.user import User
from app.schemas.inventory import (
    InventoryCreate,
    InventoryUpdate,
    InventoryMove,
    InventoryResponse,
    InventoryDetailResponse,
)
from app.core.deps import get_current_user

router = APIRouter(prefix="/inventory", tags=["Inventory"])


def _enrich(inv: Inventory, db: Session) -> InventoryDetailResponse:
    item = db.query(Item).filter(Item.id == inv.item_id).first()
    loc = db.query(Location).filter(Location.id == inv.location_id).first()
    d = InventoryDetailResponse.model_validate(inv)
    d.item_name = item.name if item else ""
    d.item_sku = item.sku if item else ""
    d.location_barcode = loc.barcode if loc else ""
    d.location_path = f"{loc.aisle}-{loc.rack}-{loc.shelf}" if loc else ""
    return d


@router.get("", response_model=List[InventoryDetailResponse])
def list_inventory(
    status: str = "",
    item_id: int = 0,
    location_id: int = 0,
    search: str = "",
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = db.query(Inventory)
    if status:
        query = query.filter(Inventory.status == status)
    if item_id:
        query = query.filter(Inventory.item_id == item_id)
    if location_id:
        query = query.filter(Inventory.location_id == location_id)
    if search:
        query = query.join(Item).filter(
            Item.name.ilike(f"%{search}%") | Item.sku.ilike(f"%{search}%")
        )
    records = query.order_by(Inventory.expiration_date.asc().nullsfirst()).all()
    return [_enrich(r, db) for r in records]


@router.post("", response_model=InventoryDetailResponse, status_code=status.HTTP_201_CREATED)
def create_inventory(
    data: InventoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    item = db.query(Item).filter(Item.id == data.item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    loc = db.query(Location).filter(Location.id == data.location_id).first()
    if not loc:
        raise HTTPException(status_code=404, detail="Location not found")

    inv = Inventory(**data.model_dump())
    db.add(inv)
    db.flush()

    txn = Transaction(
        inventory_id=inv.id,
        item_id=data.item_id,
        transaction_type="in",
        quantity=data.quantity,
        to_location_id=data.location_id,
        user_id=current_user.id,
        reference="Initial receipt",
    )
    db.add(txn)
    db.commit()
    db.refresh(inv)
    return _enrich(inv, db)


@router.get("/{inv_id}", response_model=InventoryDetailResponse)
def get_inventory(
    inv_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    inv = db.query(Inventory).filter(Inventory.id == inv_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Inventory record not found")
    return _enrich(inv, db)


@router.put("/{inv_id}", response_model=InventoryDetailResponse)
def update_inventory(
    inv_id: int,
    data: InventoryUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    inv = db.query(Inventory).filter(Inventory.id == inv_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Inventory record not found")
    for key, val in data.model_dump(exclude_unset=True).items():
        setattr(inv, key, val)
    db.commit()
    db.refresh(inv)
    return _enrich(inv, db)


@router.post("/{inv_id}/move", response_model=InventoryDetailResponse)
def move_inventory(
    inv_id: int,
    data: InventoryMove,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    inv = db.query(Inventory).filter(Inventory.id == inv_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Inventory record not found")
    if data.quantity > inv.quantity:
        raise HTTPException(status_code=400, detail="Not enough quantity to move")
    new_loc = db.query(Location).filter(Location.id == data.to_location_id).first()
    if not new_loc:
        raise HTTPException(status_code=404, detail="Destination location not found")

    old_loc_id = inv.location_id
    inv.location_id = data.to_location_id
    inv.quantity -= data.quantity

    txn = Transaction(
        inventory_id=inv.id,
        item_id=inv.item_id,
        transaction_type="move",
        quantity=data.quantity,
        from_location_id=old_loc_id,
        to_location_id=data.to_location_id,
        user_id=current_user.id,
        notes=data.notes,
    )
    db.add(txn)
    db.commit()
    db.refresh(inv)
    return _enrich(inv, db)


@router.delete("/{inv_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_inventory(
    inv_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    inv = db.query(Inventory).filter(Inventory.id == inv_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Inventory record not found")
    db.delete(inv)
    db.commit()
