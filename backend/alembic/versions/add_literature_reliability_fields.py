"""Add literature reliability fields

Revision ID: add_literature_reliability
Revises: 
Create Date: 2024-12-19 10:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'add_literature_reliability'
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    """Add reliability_score and source_reliability columns to literature table"""
    
    # Add new columns
    op.add_column('literature', 
                  sa.Column('reliability_score', sa.Float(), default=0.5, nullable=True))
    op.add_column('literature', 
                  sa.Column('source_reliability', sa.String(50), default='unknown', nullable=True))
    
    # Update existing records with default values
    op.execute("UPDATE literature SET reliability_score = 0.5 WHERE reliability_score IS NULL")
    op.execute("UPDATE literature SET source_reliability = 'unknown' WHERE source_reliability IS NULL")


def downgrade():
    """Remove reliability_score and source_reliability columns from literature table"""
    
    op.drop_column('literature', 'source_reliability')
    op.drop_column('literature', 'reliability_score')