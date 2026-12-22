#!/usr/bin/env python3
"""One-off helper: reset a user's password hash in production MySQL."""
import argparse
import subprocess
import sys

try:
    import bcrypt
except ImportError:
    print("Install bcrypt: pip install bcrypt", file=sys.stderr)
    sys.exit(1)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--username", required=True)
    parser.add_argument("--password", required=True)
    parser.add_argument("--mysql-user", default="admin")
    parser.add_argument("--mysql-password", required=True)
    parser.add_argument("--database", default="lynq")
    args = parser.parse_args()

    password_hash = bcrypt.hashpw(args.password.encode(), bcrypt.gensalt(12)).decode()
    sql = (
        f"UPDATE users SET password='{password_hash}', must_change_password=1 "
        f"WHERE username='{args.username}';\n"
    )
    subprocess.run(
        ["mysql", "-u", args.mysql_user, f"-p{args.mysql_password}", args.database],
        input=sql.encode(),
        check=True,
    )
    print(f"Password reset for @{args.username}")


if __name__ == "__main__":
    main()
