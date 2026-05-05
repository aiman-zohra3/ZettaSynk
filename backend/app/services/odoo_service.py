"""
Odoo ERP Integration Service
"""

from typing import Dict, List, Any, Optional
import logging
import os
import json
import socket
import xmlrpc.client
import urllib.parse
import http.client

logger = logging.getLogger(__name__)


class OdooClient:
    """
    Client for interacting with Odoo via XML-RPC
    
    Attributes:
        url: URL of the Odoo instance
        db: Database name
        username: Username for authentication
        password: Password for authentication
        uid: User ID after authentication
    """

    def __init__(
        self, url: str, db: str, username: str, password: str, timeout: int = 30, verify_ssl: bool = True
    ):
        """
        Initialize Odoo client

        Args:
            url: URL of the Odoo instance (with or without http/https)
            db: Database name
            username: Username for authentication
            password: Password for authentication
            timeout: Request timeout in seconds
            verify_ssl: Whether to verify SSL certificates
        """
        # Normalize URL
        if not url.startswith(("http://", "https://")):
            url = f"http://{url}"
        if url.endswith("/"):
            url = url[:-1]

        self.url = url
        self.db = db
        self.username = username
        self.password = password
        self.timeout = timeout
        self.verify_ssl = verify_ssl
        self.uid = None

        # Determine if using HTTPS
        use_https = url.startswith("https://")

        # Extract hostname from URL
        parsed_url = urllib.parse.urlparse(url)
        hostname = parsed_url.netloc

        # Create transport with timeout and SSL verification
        transport = RedirectTransport(
            timeout=timeout, use_https=use_https, verify_ssl=verify_ssl
        )

        # Initialize XML-RPC proxies
        self._common = xmlrpc.client.ServerProxy(
            f"{url}/xmlrpc/2/common", transport=transport, allow_none=True
        )
        self._models = xmlrpc.client.ServerProxy(
            f"{url}/xmlrpc/2/object", transport=transport, allow_none=True
        )

        # Authenticate
        self._connect()

    def _connect(self):
        """Establish connection and authenticate"""
        try:
            print(f"Connecting to Odoo at {self.url}", file=os.sys.stderr)
            self.uid = self._common.authenticate(
                self.db, self.username, self.password, {}
            )
            if not self.uid:
                raise ValueError("Authentication failed: Invalid username or password")
        except (socket.error, socket.timeout, ConnectionError, TimeoutError) as e:
            print(f"Connection error: {str(e)}", file=os.sys.stderr)
            raise ConnectionError(f"Failed to connect to Odoo server: {str(e)}")
        except Exception as e:
            print(f"Authentication error: {str(e)}", file=os.sys.stderr)
            raise ValueError(f"Failed to authenticate with Odoo: {str(e)}")

    def _execute(self, model, method, *args, **kwargs):
        """Execute a method on an Odoo model"""
        print(f"[DEBUG] _execute: model={model}, method={method}, args={args}, kwargs={kwargs}", file=os.sys.stderr)
        result = self._models.execute_kw(
            self.db, self.uid, self.password, model, method, list(args), kwargs
        )
        print(f"[DEBUG] _execute result type: {type(result)}, len: {len(result) if isinstance(result, list) else 'N/A'}", file=os.sys.stderr)
        return result

    def execute_method(self, model, method, *args, **kwargs):
        """
        Execute an arbitrary method on a model

        Args:
            model: The model name (e.g., 'res.partner')
            method: Method name to execute
            *args: Positional arguments to pass to the method
            **kwargs: Keyword arguments to pass to the method

        Returns:
            Result of the method execution
        """
        return self._execute(model, method, *args, **kwargs)

    def get_models(self):
        """
        Get a list of all available models in the system

        Returns:
            Dictionary with model_names and models_details
        """
        try:
            # First search for model IDs
            model_ids = self._execute("ir.model", "search", [])

            if not model_ids:
                return {
                    "model_names": [],
                    "models_details": {},
                    "error": "No models found",
                }

            # Then read the model data
            result = self._execute("ir.model", "read", model_ids, ["model", "name"])

            # Extract and sort model names alphabetically
            models = sorted([rec["model"] for rec in result])

            # For more detailed information, include the full records
            models_info = {
                "model_names": models,
                "models_details": {
                    rec["model"]: {"name": rec.get("name", "")} for rec in result
                },
            }

            return models_info
        except Exception as e:
            print(f"Error retrieving models: {str(e)}", file=os.sys.stderr)
            return {"model_names": [], "models_details": {}, "error": str(e)}

    def get_model_info(self, model_name):
        """
        Get information about a specific model

        Args:
            model_name: Name of the model (e.g., 'res.partner')

        Returns:
            Dictionary with model information
        """
        try:
            result = self._execute(
                "ir.model",
                "search_read",
                [("model", "=", model_name)],
                {"fields": ["name", "model"]},
            )

            if not result:
                return {"error": f"Model {model_name} not found"}

            return result[0]
        except Exception as e:
            print(f"Error retrieving model info: {str(e)}", file=os.sys.stderr)
            return {"error": str(e)}

    def get_model_fields(self, model_name):
        """
        Get field definitions for a specific model

        Args:
            model_name: Name of the model (e.g., 'res.partner')

        Returns:
            Dictionary mapping field names to their definitions
        """
        try:
            fields = self._execute(model_name, "fields_get")
            return fields
        except Exception as e:
            print(f"Error retrieving fields: {str(e)}", file=os.sys.stderr)
            return {"error": str(e)}

    def search_read(
        self, model_name, domain, fields=None, offset=None, limit=None, order=None
    ):
        """
        Search for records and read their data in a single call

        Args:
            model_name: Name of the model (e.g., 'res.partner')
            domain: Search domain (e.g., [('is_company', '=', True)])
            fields: List of field names to return (None for all)
            offset: Number of records to skip
            limit: Maximum number of records to return
            order: Sorting criteria (e.g., 'name ASC, id DESC')

        Returns:
            List of dictionaries with the matching records
        """
        try:
            kwargs = {}
            if offset:
                kwargs["offset"] = offset
            if fields is not None:
                kwargs["fields"] = fields
            if limit is not None:
                kwargs["limit"] = limit
            if order is not None:
                kwargs["order"] = order

            print(f"[DEBUG] search_read: model={model_name}, domain={domain}, kwargs={kwargs}", file=os.sys.stderr)
            # execute_kw expects args as a list, first arg should be the domain
            # So we need to pass domain directly (not wrapped) and _execute will wrap it properly
            result = self._models.execute_kw(
                self.db, self.uid, self.password,
                model_name, "search_read",
                [domain],  # args list with domain as first element
                kwargs  # kwargs dict
            )
            print(f"[DEBUG] search_read result: {len(result) if result else 0} records", file=os.sys.stderr)
            return result
        except Exception as e:
            print(f"[ERROR] Error in search_read: {str(e)}", file=os.sys.stderr)
            import traceback
            traceback.print_exc(file=os.sys.stderr)
            return []
    
    def search_count(self, model_name, domain):
        """
        Count records matching the domain
        
        Args:
            model_name: Name of the model (e.g., 'res.partner')
            domain: Search domain (e.g., [('is_company', '=', True)])
            
        Returns:
            Integer count of matching records
        """
        try:
            print(f"[DEBUG] search_count: model={model_name}, domain={domain}", file=os.sys.stderr)
            # _execute wraps args in list(), so pass domain directly as a positional arg
            # This produces execute_kw(db, uid, pwd, model, 'search_count', [domain], {})
            result = self._execute(
                model_name,
                "search_count",
                domain
            )
            print(f"[DEBUG] search_count result: {result}", file=os.sys.stderr)
            return result if result else 0
        except Exception as e:
            print(f"[ERROR] Error in search_count: {str(e)}", file=os.sys.stderr)
            import traceback
            traceback.print_exc(file=os.sys.stderr)
            return 0

    def read_records(self, model_name, ids, fields=None):
        """
        Read data of records by IDs

        Args:
            model_name: Name of the model (e.g., 'res.partner')
            ids: List of record IDs to read
            fields: List of field names to return (None for all)

        Returns:
            List of dictionaries with the requested records
        """
        try:
            kwargs = {}
            if fields is not None:
                kwargs["fields"] = fields

            result = self._execute(model_name, "read", ids, kwargs)
            return result
        except Exception as e:
            print(f"Error reading records: {str(e)}", file=os.sys.stderr)
            return []

    def create_record(self, model_name, values):
        """
        Create a new record in Odoo

        Args:
            model_name: Name of the model (e.g., 'crm.lead')
            values: Dictionary of field values

        Returns:
            ID of the created record
        """
        try:
            print(f"[ODOO-CREATE] ═══════════════════════════════════════", file=os.sys.stderr)
            print(f"[ODOO-CREATE] model={model_name}", file=os.sys.stderr)
            print(f"[ODOO-CREATE] values={json.dumps(values, default=str)}", file=os.sys.stderr)
            print(f"[ODOO-CREATE] uid={self.uid}, db={self.db}", file=os.sys.stderr)
            print(f"[ODOO-CREATE] Calling execute_kw...", file=os.sys.stderr)
            result = self._models.execute_kw(
                self.db, self.uid, self.password,
                model_name, "create",
                [values]
            )
            print(f"[ODOO-CREATE] Result: {result} (type: {type(result).__name__})", file=os.sys.stderr)
            print(f"[ODOO-CREATE] ═══════════════════════════════════════", file=os.sys.stderr)
            return result
        except Exception as e:
            print(f"[ODOO-CREATE] ❌ ERROR: {str(e)}", file=os.sys.stderr)
            import traceback
            traceback.print_exc(file=os.sys.stderr)
            raise

    def write_record(self, model_name, record_ids, values):
        """
        Update existing records in Odoo

        Args:
            model_name: Name of the model (e.g., 'crm.lead')
            record_ids: List of record IDs to update
            values: Dictionary of field values to update

        Returns:
            True if successful
        """
        try:
            print(f"[ODOO-WRITE] ═══════════════════════════════════════", file=os.sys.stderr)
            print(f"[ODOO-WRITE] model={model_name}", file=os.sys.stderr)
            print(f"[ODOO-WRITE] record_ids={record_ids}", file=os.sys.stderr)
            print(f"[ODOO-WRITE] values={json.dumps(values, default=str)}", file=os.sys.stderr)
            print(f"[ODOO-WRITE] uid={self.uid}, db={self.db}", file=os.sys.stderr)
            print(f"[ODOO-WRITE] Calling execute_kw...", file=os.sys.stderr)
            result = self._models.execute_kw(
                self.db, self.uid, self.password, model_name, "write",
                [record_ids, values]
            )
            print(f"[ODOO-WRITE] Result: {result} (type: {type(result).__name__})", file=os.sys.stderr)
            print(f"[ODOO-WRITE] ═══════════════════════════════════════", file=os.sys.stderr)
            return result
        except Exception as e:
            print(f"[ODOO-WRITE] ❌ ERROR: {str(e)}", file=os.sys.stderr)
            import traceback
            traceback.print_exc(file=os.sys.stderr)
            raise

    def unlink_record(self, model_name, record_ids):
        """
        Delete records from Odoo

        Args:
            model_name: Name of the model (e.g., 'crm.lead')
            record_ids: List of record IDs to delete

        Returns:
            True if successful
        """
        try:
            print(f"[ODOO-DELETE] ═══════════════════════════════════════", file=os.sys.stderr)
            print(f"[ODOO-DELETE] model={model_name}", file=os.sys.stderr)
            print(f"[ODOO-DELETE] record_ids={record_ids}", file=os.sys.stderr)
            print(f"[ODOO-DELETE] uid={self.uid}, db={self.db}", file=os.sys.stderr)
            print(f"[ODOO-DELETE] Calling execute_kw...", file=os.sys.stderr)
            result = self._models.execute_kw(
                self.db, self.uid, self.password,
                model_name, "unlink",
                [record_ids]
            )
            print(f"[ODOO-DELETE] Result: {result} (type: {type(result).__name__})", file=os.sys.stderr)
            print(f"[ODOO-DELETE] ═══════════════════════════════════════", file=os.sys.stderr)
            return result
        except Exception as e:
            print(f"[ODOO-DELETE] ❌ ERROR: {str(e)}", file=os.sys.stderr)
            import traceback
            traceback.print_exc(file=os.sys.stderr)
            raise


class RedirectTransport(xmlrpc.client.Transport):
    """Transport that adds timeout, SSL verification, and redirect handling"""

    def __init__(
        self, timeout=10, use_https=True, verify_ssl=True, max_redirects=5, proxy=None
    ):
        super().__init__()
        self.timeout = timeout
        self.use_https = use_https
        self.verify_ssl = verify_ssl
        self.max_redirects = max_redirects
        self.proxy = proxy or os.environ.get("HTTP_PROXY")

        if use_https and not verify_ssl:
            import ssl

            self.context = ssl._create_unverified_context()

    def make_connection(self, host):
        if self.proxy:
            proxy_url = urllib.parse.urlparse(self.proxy)
            connection = http.client.HTTPConnection(
                proxy_url.hostname, proxy_url.port, timeout=self.timeout
            )
            connection.set_tunnel(host)
        else:
            if self.use_https and not self.verify_ssl:
                connection = http.client.HTTPSConnection(
                    host, timeout=self.timeout, context=self.context
                )
            else:
                if self.use_https:
                    connection = http.client.HTTPSConnection(host, timeout=self.timeout)
                else:
                    connection = http.client.HTTPConnection(host, timeout=self.timeout)

        return connection

    def request(self, host, handler, request_body, verbose):
        """Send HTTP request with retry for redirects"""
        redirects = 0
        while redirects < self.max_redirects:
            try:
                print(f"Making request to {host}{handler}", file=os.sys.stderr)
                return super().request(host, handler, request_body, verbose)
            except xmlrpc.client.ProtocolError as err:
                if err.errcode in (301, 302, 303, 307, 308) and err.headers.get(
                    "location"
                ):
                    redirects += 1
                    location = err.headers.get("location")
                    parsed = urllib.parse.urlparse(location)
                    if parsed.netloc:
                        host = parsed.netloc
                    handler = parsed.path
                    if parsed.query:
                        handler += "?" + parsed.query
                else:
                    raise
            except Exception as e:
                print(f"Error during request: {str(e)}", file=os.sys.stderr)
                raise

        raise xmlrpc.client.ProtocolError(host + handler, 310, "Too many redirects", {})


class OdooService:
    """Service for interacting with Odoo ERP"""
    
    def __init__(self):
        """Initialize Odoo service"""
        self.client: Optional[OdooClient] = None
        self._load_config()
    
    def is_available(self) -> bool:
        """Check if Odoo client is available"""
        return self.client is not None
    
    def _load_config(self):
        """Load Odoo configuration from environment variables"""
        try:
            # Get configuration from settings
            from app.config import settings
            
            url = settings.ODOO_URL
            db = settings.ODOO_DB
            username = settings.ODOO_USERNAME
            password = settings.ODOO_PASSWORD
            
            logger.info(f"Odoo config - URL: {url}, DB: {db}, Username: {username}")
            
            if not all([url, db, username, password]):
                logger.error("Odoo credentials not configured. Missing required fields.")
                self.client = None
                return
            
            # Get additional options
            timeout = 30
            verify_ssl = True
            
            logger.info(f"Initializing Odoo client for {url}")
            self.client = OdooClient(
                url=url,
                db=db,
                username=username,
                password=password,
                timeout=timeout,
                verify_ssl=verify_ssl
            )
            logger.info("Odoo client initialized successfully")
        except Exception as e:
            logger.error(f"Failed to initialize Odoo client: {str(e)}", exc_info=True)
            self.client = None
    
    async def get_inventory(self, product_id: Optional[str] = None) -> Dict[str, Any]:
        """
        Get inventory data from Odoo
        
        Args:
            product_id: Optional product ID to filter
            
        Returns:
            Inventory data
        """
        if not self.client:
            return {"status": "error", "message": "Odoo client not configured"}
        
        try:
            domain = []
            if product_id:
                domain.append(("product_id", "=", int(product_id)))
            
            # Search for stock quants (inventory)
            inventory = self.client.search_read(
                "stock.quant",
                domain,
                fields=["product_id", "location_id", "quantity", "reserved_quantity"],
                limit=100
            )
            
            return {
                "status": "success",
                "data": inventory
            }
        except Exception as e:
            logger.error(f"Error fetching inventory: {str(e)}")
            return {"status": "error", "message": str(e)}
    
    async def create_sales_order(self, order_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Create a sales order in Odoo
        
        Args:
            order_data: Order information including partner_id, order_line
            
        Returns:
            Created order details
        """
        if not self.client:
            return {"status": "error", "message": "Odoo client not configured"}
        
        try:
            # Create sales order using execute_method
            order_id = self.client.execute_method(
                "sale.order",
                "create",
                order_data
            )
            
            # Read the created order
            order = self.client.read_records("sale.order", [order_id])
            
            return {
                "status": "success",
                "order_id": order_id,
                "order": order[0] if order else {}
            }
        except Exception as e:
            logger.error(f"Error creating sales order: {str(e)}")
            return {"status": "error", "message": str(e)}
    
    async def sync_data(self) -> Dict[str, Any]:
        """
        Sync data from Odoo
        
        Returns:
            Sync status
        """
        if not self.client:
            return {"status": "error", "message": "Odoo client not configured"}
        
        try:
            # Get models info as a sync test
            models = self.client.get_models()
            
            return {
                "status": "success",
                "synced_records": len(models.get("model_names", [])),
                "message": "Odoo sync completed"
            }
        except Exception as e:
            logger.error(f"Error syncing Odoo data: {str(e)}")
            return {"status": "error", "message": str(e)}


# Singleton instance
_odoo_service: Optional[OdooService] = None


def get_odoo_service() -> OdooService:
    """
    Get or create Odoo service singleton.
    Priority:
      1. Credentials from .env (ODOO_URL / ODOO_DB / ODOO_USERNAME / ODOO_PASSWORD)
      2. First active+connected entry from the Supabase odoo_connections pool
    """
    global _odoo_service
    if _odoo_service is None:
        _odoo_service = OdooService()

    # If env-based client is absent, fall back to the Supabase connection pool
    if not _odoo_service.client:
        try:
            from app.services.odoo_connections import get_active_clients
            clients = get_active_clients()
            if clients:
                _odoo_service.client = clients[0]
                logger.info("get_odoo_service: using pool client (Supabase connection)")
        except Exception as e:
            logger.warning("get_odoo_service pool fallback failed: %s", e)

    return _odoo_service
