"""Create (or promote) an administrator account. The only way to get a first admin in production.

Usage (from backend/):  python -m scripts.create_admin you@example.org "Your Name"
The password is read from the ADMIN_PASSWORD environment variable, or prompted for (it is never taken from the command line).
"""
import getpass
import os
import sys

from sqlalchemy import select

from app.core.security import hash_password
from app.database.session import SessionLocal
from app.models import User, UserProfile
from app.schemas.user import _strong  # same password rules as the API


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    email, name = sys.argv[1].strip().lower(), sys.argv[2].strip()
    if "@" not in email or len(name) < 2:
        sys.exit("Enter a valid email address and a name.")
    password = os.environ.get("ADMIN_PASSWORD") or getpass.getpass("Password (10+ characters, letters and digits): ")
    try:
        _strong(password)
    except ValueError as e:
        sys.exit(str(e))
    with SessionLocal() as db:
        u = db.scalar(select(User).where(User.email == email))
        if u:
            u.role, u.is_active, u.password_hash = "admin", True, hash_password(password)
            print(f"Updated existing user {email}: now an active admin with the new password.")
        else:
            u = User(email=email, password_hash=hash_password(password), role="admin")
            u.profile = UserProfile(full_name=name)
            db.add(u)
            print(f"Created admin {email}.")
        db.commit()


if __name__ == "__main__":
    main()
