"""Genie agent. If a Genie space id is configured, calls the Genie
Conversation API. Otherwise falls back to the direct SQL agent."""
import logging

from config import GENIE_SPACE_ID
import genie_client
from agents import sql_agent

logger = logging.getLogger(__name__)


def run(question: str) -> dict:
    """Returns: {sql, columns, rows, row_count, narrative, status}."""
    if GENIE_SPACE_ID and GENIE_SPACE_ID != "REPLACE_AT_DEPLOY_TIME":
        out = genie_client.ask_genie(question)
        if out.get("status") == "ok":
            return out
        logger.warning(f"Genie call failed ({out.get('error')}), falling back to SQL agent")
    return sql_agent.run(question)
