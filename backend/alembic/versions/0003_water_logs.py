"""Create the water log table."""

import sqlalchemy as sa

from alembic import op

revision = "0003_water_logs"
down_revision = "0002_phone_auth"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "water_logs",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "user_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False
        ),
        sa.Column("request_id", sa.String(36), nullable=False),
        sa.Column("amount_ml", sa.Integer(), nullable=False),
        sa.Column("logged_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("amount_ml BETWEEN 50 AND 2000", name="ck_water_amount"),
        sa.UniqueConstraint("user_id", "request_id", name="uq_water_request"),
    )
    op.create_index("ix_water_logs_user_logged_at", "water_logs", ["user_id", "logged_at"])


def downgrade() -> None:
    op.drop_table("water_logs")
