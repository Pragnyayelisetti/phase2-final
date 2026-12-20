from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator


SupportedChatLanguage = Literal["en", "te", "hi"]


class RAGQueryRequest(BaseModel):
    query: str = Field(..., description="Natural language question about personal competitive programming submissions.")
    top_k: Optional[int] = Field(default=5, description="Maximum number of unique submission context sources to retrieve.")
    language: SupportedChatLanguage = Field(
        default="en",
        description="Response language for AI coaching explanations: 'en' (English), 'te' (Telugu), or 'hi' (Hindi).",
    )

    @field_validator("language", mode="before")
    @classmethod
    def _default_and_normalize_language(cls, value):
        if value is None:
            return "en"
        if isinstance(value, str):
            return value.strip().lower()
        return value


class RAGSourceCitation(BaseModel):
    submission_id: str
    problem_id: str
    problem_title: str
    platform: str
    language: str
    has_source_code: bool
    similarity_score: float


class RAGQueryResponse(BaseModel):
    query: str
    answer: str
    language: str = "en"
    sources: List[RAGSourceCitation]
    retrieval_count: int
    has_relevant_context: bool
    intent_category: Optional[str] = None
    analytics_summary: Optional[dict] = None
    citation_check: Optional[dict] = None
    reranker_info: Optional[dict] = None
