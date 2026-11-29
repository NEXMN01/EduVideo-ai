# FastAPI backend

For local development outside Docker:

```bash
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\\Scripts\\activate
pip install -r requirements.txt
export DATABASE_URL='postgresql+psycopg://eduvideo:eduvideo@localhost:5432/eduvideo'
uvicorn app.main:app --reload
```

Interactive API documentation: `http://localhost:8000/docs`.
