"""Add verified phone identities and shared OTP rate limits."""

import sqlalchemy as sa

from alembic import op

revision = "0002_phone_auth"
down_revision = "0001_create_users_table"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.alter_column("users", "email", existing_type=sa.String(255), nullable=True)
    op.create_table(
        "phone_identities",
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("phone_number", sa.String(16), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("user_id"),
        sa.UniqueConstraint("phone_number"),
    )
    op.create_table(
        "phone_rate_limits",
        sa.Column("key", sa.String(64), nullable=False),
        sa.Column("window", sa.Integer(), nullable=False),
        sa.Column("attempts", sa.Integer(), nullable=False),
        sa.PrimaryKeyConstraint("key", "window"),
    )
    op.create_index("ix_phone_rate_limits_window", "phone_rate_limits", ["window"])


def downgrade() -> None:
    # With phone-only accounts present, PostgreSQL rejects this transaction.
    op.alter_column("users", "email", existing_type=sa.String(255), nullable=False)
    op.drop_table("phone_rate_limits")
    op.drop_table("phone_identities")
