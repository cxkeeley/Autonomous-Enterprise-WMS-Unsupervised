from sqlalchemy import Column, Integer, String, DateTime, func

from app.database import Base


class Location(Base):
    __tablename__ = "locations"

    id = Column(Integer, primary_key=True, index=True)
    aisle = Column(String(20), nullable=False)
    rack = Column(String(20), nullable=False)
    shelf = Column(String(20), nullable=False)
    bin = Column(String(20), default="")
    barcode = Column(String(100), unique=True, nullable=True)
    description = Column(String(255), default="")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
