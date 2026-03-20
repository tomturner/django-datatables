# AGENTS.md

## Cursor Cloud specific instructions

### Project overview

This is `django-filtered-datatables`, a Django library for rendering DataTables with dynamic JS filters. The repo contains:
- `django_datatables/` — the reusable library package
- `django/` — a demo Django project (`demo_datatables`) with sample data (SQLite)

No automated tests or lint configuration exist in this repository.

### Running the demo dev server

```bash
cd /workspace/django
source /workspace/venv/bin/activate
PYTHONPATH=/workspace python manage.py migrate
PYTHONPATH=/workspace python manage.py import_data
PYTHONPATH=/workspace python manage.py runserver 0.0.0.0:8006
```

The app is served at `http://localhost:8006`. It uses SQLite — no external databases needed.

### Key gotchas

- **`PYTHONPATH` must include `/workspace`** so that the local `django_datatables` package is importable (mirrors the docker-compose `PYTHONPATH=/dt` setup).
- **`django-tab-menus` must be installed from git** (`git+https://github.com/jonesim/django-menus`), not PyPI v0.0.16. The PyPI release ships `django_menus/menu.py` as a file, but the demo's `menu_examples` dependency needs it as a package (`django_menus/menu/`). The update script handles this.
- `ALLOWED_HOSTS` is empty but `DEBUG=True`, so Django allows access from `localhost`/`127.0.0.1` only.
- The `manage.py check` command shows warnings (W042 from `modal_examples`, W005 namespace) — these are pre-existing and non-blocking.
