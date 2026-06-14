#!/bin/bash
cd "$(dirname "$0")"
python -c "from app.seed import seed; seed()"
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
