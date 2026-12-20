from datetime import datetime
from typing import Dict, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.auth.password_policy import validate_password_policy


class UserRegisterRequest(BaseModel):
    email: EmailStr = Field(..., description="User email address")
    username: str = Field(..., min_length=3, max_length=30, description="Unique username")
    password: str = Field(..., min_length=1, description="Plaintext password")

    model_config = ConfigDict(str_strip_whitespace=True)

    @field_validator("password")
    @classmethod
    def check_password_policy(cls, v: str) -> str:
        return validate_password_policy(v)


class UserLoginRequest(BaseModel):
    email_or_username: str = Field(..., description="User registered email or username")
    password: str = Field(..., description="User password")

    model_config = ConfigDict(str_strip_whitespace=True)


class UserResponse(BaseModel):
    id: str
    email: str
    username: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int = 1800  # seconds (<= 30 minutes)
    user: UserResponse


class RefreshTokenRequest(BaseModel):
    refresh_token: Optional[str] = Field(
        default=None,
        description="Optional fallback when not sent via HttpOnly cookie",
    )


class DeleteAccountRequest(BaseModel):
    password: str = Field(..., min_length=1, description="Current password confirmation")
    confirmation: str = Field(..., description="Must equal 'DELETE' to confirm permanent erasure")


class DeleteAccountResponse(BaseModel):
    status: str  # "deleted" | "deleted_cleanup_pending"
    message: str
    cleanup_id: Optional[str] = None
    chroma_cleanup_done: bool = False
    files_cleanup_done: bool = False
    vectors_deleted: int = 0
    sessions_revoked: int = 0
    sql_records_deleted: Dict[str, int] = {}
