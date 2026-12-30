import os

DATABASE_URL = os.environ["DATABASE_URL"]
SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SITES_PERMITIDOS = os.environ["SITES_PERMITIDOS"].split(",")
