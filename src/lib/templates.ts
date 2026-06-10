import { ScraperConfig, TelegramConfig } from '../types';

export function generateScraperPython(config: ScraperConfig): string {
  return `import sqlite3
import re
import requests
from bs4 import BeautifulSoup

# ==============================================================================
# CONFIGURATION
# ==============================================================================
# The target URL of the e-commerce product page you wish to scrape
TARGET_URL = "${config.targetUrl}"

# Custom CSS Selectors for e-commerce elements
# Update these to match the HTML structure of your target website.
# For example: 
#   - Selector for title:   "h1.product-title", "span#item-name", etc.
#   - Selector for price:   "span.price-tag", "div#current-price", etc.
#   - Selector for status:  "div.in-stock-label", "span.inventory", etc.
SELECTOR_TITLE = "${config.titleSelector}"      # CSS selector for the Product Title
SELECTOR_PRICE = "${config.priceSelector}"      # CSS selector for the Current Price
SELECTOR_STATUS = "${config.statusSelector}"    # CSS selector for the Availability Status

# SQLite database file to persist scraped prices locally
DATABASE_NAME = "${config.dbName}"

# Robust headers mimicking a standard modern desktop browser to bypass basic anti-scraping blocks
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    "Accept-Encoding": "gzip, deflate, br",
    "Referer": "https://www.google.com/",
    "Connection": "keep-alive"
}

def init_database():
    """Initializes the local SQLite database and creates the products table if it doesn't exist."""
    conn = sqlite3.connect(DATABASE_NAME)
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS products (
            url TEXT PRIMARY KEY,
            title TEXT,
            last_price REAL,
            status TEXT,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    conn.close()

def parse_price(price_string):
    """
    Cleans up a raw parsed price string and returns a float.
    Handles currency symbols, commas, and whitespace.
    """
    if not price_string:
        return 0.0
    # Remove currency symbols ($, €, £, etc.) and commas
    cleaned = re.sub(r'[^\\d.]', '', price_string)
    try:
        return float(cleaned)
    except ValueError:
        return 0.0

def scrape_product():
    """Fetches the target HTML, parses e-commerce product details, and handles price history in SQLite."""
    print(f"[INFO] Triggering HTTP request to target URL: {TARGET_URL}")
    
    try:
        # Step 1: Send high-speed HTTP request
        response = requests.get(TARGET_URL, headers=HEADERS, timeout=10)
        
        # Raise an exception for HTTP errors (4xx, 5xx)
        response.raise_for_status()
        
        # Step 2: Initialize BeautifulSoup element parser
        soup = BeautifulSoup(response.content, 'html.parser')
        
        # Step 3: Extract information based on CSS selectors
        title_elem = soup.select_one(SELECTOR_TITLE)
        price_elem = soup.select_one(SELECTOR_PRICE)
        status_elem = soup.select_one(SELECTOR_STATUS)
        
        # Clean extracted text or supply logical fallback data
        title = title_elem.text.strip() if title_elem else "Unknown Product"
        raw_price = price_elem.text.strip() if price_elem else "$0.00"
        status = status_elem.text.strip() if status_elem else "Unknown Static State"
        
        current_price = parse_price(raw_price)
        
        print("\\n--- Parsed E-Commerce Metrics ---")
        print(f"Product Name : {title}")
        print(f"Raw Price    : {raw_price} (Parsed: \${current_price:.2f})")
        print(f"Status       : {status}")
        print("---------------------------------\\n")
        
        if not title_elem or not price_elem:
            print("[WARNING] Could not find critical elements on page. Check your CSS Selectors.")
            
        # Step 4: Compare values in SQLite database
        handle_database_record(title, current_price, status)
        
    except requests.exceptions.RequestException as e:
        print(f"[ERROR] High-speed GET request failed: {e}")

def handle_database_record(title, current_price, status):
    """Persists records in SQLite and detects if the price has dropped."""
    conn = sqlite3.connect(DATABASE_NAME)
    cursor = conn.cursor()
    
    # Query database for an existing URL match
    cursor.execute("SELECT title, last_price, status FROM products WHERE url = ?", (TARGET_URL,))
    row = cursor.fetchone()
    
    if row is None:
        # Create a new entry if the URL isn't already registered
        print(f"[DATABASE] First-time tracking. Inserting record for '{title}' at \${current_price:.2f}")
        cursor.execute(
            "INSERT INTO products (url, title, last_price, status) VALUES (?, ?, ?, ?)",
            (TARGET_URL, title, current_price, status)
        )
    else:
        saved_title, saved_price, saved_status = row
        print(f"[DATABASE] Current Record: Last saved price was \${saved_price:.2f}")
        
        # Check if the new price represents a saving
        if current_price < saved_price:
            print("*" * 50)
            print(" PRICE DROP ALERT! ")
            print(f" Saved Price : \${saved_price:.2f}")
            print(f" New Low     : \${current_price:.2f} (Saving: \${saved_price - current_price:.2f})")
            print("*" * 50)
            
            # Update database record with the new low price
            cursor.execute(
                "UPDATE products SET last_price = ?, status = ?, title = ?, updated_at = CURRENT_TIMESTAMP WHERE url = ?",
                (current_price, status, title, TARGET_URL)
            )
        elif current_price > saved_price:
            print(f"[DATABASE] Price increased to \${current_price:.2f} from \${saved_price:.2f} (Keeping baseline tracking unchanged).")
        else:
            print("[DATABASE] No price change detected. Price is stable.")
            
            # Optionally update status anyway
            cursor.execute(
                "UPDATE products SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE url = ?",
                (status, TARGET_URL)
            )
            
    conn.commit()
    conn.close()

if __name__ == "__main__":
    init_database()
    scrape_product()
`;
}

export function generateTelegramPython(config: TelegramConfig): string {
  const urgencyHeader = config.includeUrgency ? "🔥 COMPETING DEAL ALERT! 🔥" : "📢 NEW DEAL IS LIVE! 📢";
  return `import requests

# ==============================================================================
# CONFIGURATION
# ==============================================================================
# Retrieve your Telegram bot credentials from Telegram BotFather
TELEGRAM_BOT_TOKEN = "${config.botToken}"

# Target destination channel or chat ID (e.g., "@my_deals_channel" or numeric ID)
TELEGRAM_CHAT_ID = "${config.chatId}"

# Deal information to construct the message
PRODUCT_TITLE = "${config.productTitle}"
DEAL_PRICE = "${config.dealPrice}"
AFFILIATE_LINK = "${config.affiliateLink}"

def generate_deal_markdown():
    """Generates a polished, high-conversion Marketing Message using standard Markdown."""
    urgency_header = "${urgencyHeader}"
    
    # Constructing a cleanly formatted, highly visual markdowns message
    markdown_content = (
        f"{urgency_header}\\n\\n"
        f"🎯 **{PRODUCT_TITLE}**\\n\\n"
        f"💵 **Exclusive Strike Price:** \`{DEAL_PRICE}\`\\n"
        f"⚡ *Limited quantities available at this price point!*\\n\\n"
        f"👉 [Buy Now & Claim Deal!]({AFFILIATE_LINK})"
    )
    return markdown_content

def post_deal_to_telegram():
    """Sends the marketing message directly to the Telegram Channel using raw HTTP requests."""
    if not TELEGRAM_BOT_TOKEN or TELEGRAM_BOT_TOKEN == "ENTER_YOUR_BOT_TOKEN":
        print("[ERROR] Please configure a valid TELEGRAM_BOT_TOKEN before executing.")
        return

    # Telegram Bot API Endpoint for sending text messages
    api_url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage"
    
    # Render the styled promotional markdown
    message_text = generate_deal_markdown()
    
    # Request body parameters
    # Note: Using Markdown parsing mode
    payload = {
        "chat_id": TELEGRAM_CHAT_ID,
        "text": message_text,
        "parse_mode": "Markdown",
        "disable_web_page_preview": False
    }
    
    print(f"[INFO] Initializing raw HTTP POST to bot endpoint...")
    print(f"[INFO] Destination Target Chat: {TELEGRAM_CHAT_ID}")
    
    try:
        # Fire raw HTTP Request directly to Telegram Bot API
        response = requests.post(api_url, json=payload, timeout=10)
        
        # Parse the JSON response
        response_data = response.json()
        
        if response.status_code == 200 and response_data.get("ok"):
            print("=" * 50)
            print(" SUCCESS: Deal posted cleanly to Telegram! ")
            print(f" Message ID: {response_data['result']['message_id']}")
            print(f" Target Chat: {response_data['result']['chat'].get('title') or response_data['result']['chat'].get('username') or TELEGRAM_CHAT_ID}")
            print("=" * 50)
        else:
            print("=" * 50)
            print(" FAILURE: Telegram Bot API rejected request! ")
            print(f" Status Code : {response.status_code}")
            print(f" Error Detail: {response_data.get('description', 'Unknown API Error')}")
            print(" Please check your Bot Token, and ensure the Bot is an Administrator of your channel.")
            print("=" * 50)
            
    except requests.exceptions.RequestException as e:
        print(f"[ERROR] Connection failure addressing Telegram Bot API: {e}")

if __name__ == "__main__":
    post_deal_to_telegram()
`;
}
