from dataclasses import dataclass
from datetime import UTC, datetime

import jwt
from fastapi import Depends, Header, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.db.session import get_db
from app.models import Membership, Team, User


@dataclass
class Actor:
    user_id: str
    email: str
    name: str
    team_id: str
    team_slug: str
    role: str


def decode_session_bridge(token: str) -> dict:
    settings = get_settings()
    try:
        payload = jwt.decode(
            token,
            settings.internal_api_secret,
            algorithms=["HS256"],
        )
    except jwt.PyJWTError as exc:  # pragma: no cover - auth guard
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid session bridge") from exc

    exp = payload.get("exp")
    if exp and datetime.fromtimestamp(exp, UTC) < datetime.now(UTC):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session bridge expired")

    return payload


async def require_actor(
    x_internal_session: str | None = Header(default=None),
    session: AsyncSession = Depends(get_db),
) -> Actor:
    if not x_internal_session:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing session bridge")

    payload = decode_session_bridge(x_internal_session)

    email = payload.get("email")
    team_slug = payload.get("team_slug")
    if not email or not team_slug:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incomplete session bridge")

    user = await session.scalar(select(User).where(User.email == email))
    team = await session.scalar(select(Team).where(Team.slug == team_slug))
    if not user or not team:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Actor not provisioned")

    membership = await session.scalar(
        select(Membership).where(Membership.user_id == user.id, Membership.team_id == team.id)
    )
    if not membership:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="No team membership")

    return Actor(
        user_id=str(user.id),
        email=user.email,
        name=user.name,
        team_id=str(team.id),
        team_slug=team.slug,
        role=membership.role.value,
    )
