"""Email Service for Workflows"""
import smtplib
import os
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Dict, Optional
import logging

logger = logging.getLogger(__name__)


def _smtp_password_clean(raw: str) -> str:
    """Gmail app passwords are often shown with spaces; SMTP login expects no spaces."""
    return (raw or "").replace(" ", "").strip()


class EmailService:
    """SMTP Email Service"""

    def _reload_from_env_and_settings(self) -> None:
        _default_user = "aimanzohra02@gmail.com"
        try:
            from pathlib import Path
            from dotenv import load_dotenv

            _env = Path(__file__).resolve().parents[2] / ".env"
            if _env.is_file():
                load_dotenv(_env, override=True)
        except Exception:
            pass

        try:
            from app.config import settings

            # Prefer os.environ (refreshed by load_dotenv above) over cached Settings.
            self.smtp_host = (
                os.getenv("SMTP_HOST", "").strip() or settings.SMTP_HOST or "smtp.gmail.com"
            ).strip()
            self.smtp_port = int(os.getenv("SMTP_PORT") or settings.SMTP_PORT or 587)
            self.smtp_username = (
                os.getenv("SMTP_USERNAME", "").strip()
                or (settings.SMTP_USERNAME or "").strip()
                or _default_user
            )
            pwd = os.getenv("SMTP_PASSWORD", "") or (settings.SMTP_PASSWORD or "")
            self.smtp_password = _smtp_password_clean(pwd)
            fe = os.getenv("SMTP_FROM_EMAIL", "").strip() or (settings.SMTP_FROM_EMAIL or "").strip()
            self.from_email = fe or self.smtp_username
            self.from_name = (
                os.getenv("SMTP_FROM_NAME", "").strip() or settings.SMTP_FROM_NAME or "ZettaSynk"
            ).strip()
            tls_raw = os.getenv("SMTP_USE_TLS")
            if tls_raw is not None and str(tls_raw).strip() != "":
                self.use_tls = str(tls_raw).lower() in ("1", "true", "yes", "on")
            else:
                self.use_tls = bool(settings.SMTP_USE_TLS)
        except Exception as e:
            logger.warning("SMTP settings fallback to env only: %s", e)
            self.smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com").strip()
            self.smtp_port = int(os.getenv("SMTP_PORT", "587"))
            self.smtp_username = os.getenv("SMTP_USERNAME", _default_user).strip() or _default_user
            self.smtp_password = _smtp_password_clean(os.getenv("SMTP_PASSWORD", ""))
            self.from_email = os.getenv("SMTP_FROM_EMAIL", self.smtp_username).strip()
            self.from_name = os.getenv("SMTP_FROM_NAME", "ZettaSynk").strip()
            self.use_tls = os.getenv("SMTP_USE_TLS", "true").lower() == "true"

    def __init__(self):
        self._reload_from_env_and_settings()
    
    def send_email(
        self,
        to_email: str,
        subject: str,
        body: str,
        variables: Optional[Dict[str, str]] = None,
        from_address: Optional[str] = None,
    ) -> bool:
        """
        Send email via SMTP
        
        Args:
            to_email: Recipient email address
            subject: Email subject
            body: Email body (can contain {variable} placeholders)
            variables: Dict of variables to replace in body
        
        Returns:
            bool: True if sent successfully, False otherwise
        """
        try:
            self._reload_from_env_and_settings()

            # Replace variables in body
            if variables:
                for key, value in variables.items():
                    body = body.replace(f"{{{key}}}", str(value))
                    subject = subject.replace(f"{{{key}}}", str(value))
            
            from_addr = (from_address or self.from_email or self.smtp_username).strip()

            # Create message
            msg = MIMEMultipart('alternative')
            msg['From'] = f"{self.from_name} <{from_addr}>"
            msg['To'] = to_email
            msg['Subject'] = subject
            
            # Add body
            text_part = MIMEText(body, 'plain')
            msg.attach(text_part)
            
            # Connect to SMTP server
            if self.use_tls:
                server = smtplib.SMTP(self.smtp_host, self.smtp_port)
                server.starttls()
            else:
                server = smtplib.SMTP_SSL(self.smtp_host, self.smtp_port)
            
            if not self.smtp_password:
                logger.error("SMTP_PASSWORD is empty — set it in backend/.env (use a Gmail App Password).")
                return False

            if not self.smtp_username:
                logger.error("SMTP_USERNAME is empty — set it in backend/.env to your Gmail address.")
                return False

            server.login(self.smtp_username, self.smtp_password)
            
            # Send email
            server.send_message(msg)
            server.quit()
            
            logger.info(f"Email sent successfully to {to_email}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to send email to {to_email}: {e}")
            return False
    
    def is_configured(self) -> bool:
        """Check if email service is properly configured"""
        return bool(self.smtp_host and self.smtp_username and self.smtp_password)


# Singleton instance
_email_service = None


def get_email_service() -> EmailService:
    """Get email service instance"""
    global _email_service
    if _email_service is None:
        _email_service = EmailService()
    return _email_service
