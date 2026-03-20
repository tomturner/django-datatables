# AGENTS.md

## Cursor Cloud specific instructions

### Overview

This is **django-filtered-datatables** — a Django library for rendering interactive DataTables with dynamic JS filters. The repo includes:

- `django_datatables/` — the reusable Django app/library
- `django/` — a demo Django project (`demo_datatables`) with sample data

### Running the demo application

All Django management commands must be run from `/workspace/django/` with `PYTHONPATH=/workspace` so the library is importable:

```
export PYTHONPATH=/workspace
cd /workspace/django
python3 manage.py migrate
python3 manage.py import_data
python3 manage.py runserver 0.0.0.0:8006
```

The app serves on port **8006** and redirects `/` to `/example-1`.

### Key caveats

- **`django-tab-menus` must be installed from git**, not PyPI. The PyPI version (0.0.16) has `django_menus/menu.py` as a flat file, but the `menu-examples` dependency (also from git) expects `django_menus/menu/` as a package directory. Install with: `pip install git+https://github.com/jonesim/django-menus`
- The database is **SQLite** (`django/db.sqlite3`), no external DB needed.
- Django system checks produce pre-existing **warnings** (namespace uniqueness, `DEFAULT_AUTO_FIELD`) — these are not errors and do not block functionality.
- There are **no automated tests** in this repository (`python3 manage.py test` finds 0 tests).
- There is **no lint configuration** (no flake8, pyproject.toml, or similar). Use `python3 manage.py check` as a basic validation.

### Lint / Test / Build / Run

| Action | Command | Working dir |
|--------|---------|-------------|
| System check | `PYTHONPATH=/workspace python3 manage.py check` | `/workspace/django` |
| Run tests | `PYTHONPATH=/workspace python3 manage.py test` | `/workspace/django` |
| Dev server | `PYTHONPATH=/workspace python3 manage.py runserver 0.0.0.0:8006` | `/workspace/django` |
| Migrate | `PYTHONPATH=/workspace python3 manage.py migrate` | `/workspace/django` |
| Seed data | `PYTHONPATH=/workspace python3 manage.py import_data` | `/workspace/django` |
