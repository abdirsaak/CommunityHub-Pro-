#!/usr/bin/env python3
"""
Initialize payment configuration table
"""

from app.config import create_app
from app.models import db, PaymentConfig
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def init_payment_config():
    """Initialize the payment configuration table."""
    app = create_app()
    
    with app.app_context():
        try:
            # Create payment_config table if it doesn't exist
            logger.info("Creating payment configuration table...")
            db.create_all()
            
            # Check if default config exists, if not create it
            config = PaymentConfig.query.first()
            if not config:
                config = PaymentConfig(cycle_days=30)
                db.session.add(config)
                db.session.commit()
                logger.info("Default payment configuration created: 30 days cycle")
            else:
                logger.info(f"Payment configuration exists: {config.cycle_days} days cycle")
            
            logger.info("Payment configuration initialization completed!")
            
        except Exception as e:
            logger.error(f"Error initializing payment configuration: {str(e)}")
            return False
        
        return True

if __name__ == '__main__':
    print("Initializing Payment Configuration Table")
    print("=" * 40)
    success = init_payment_config()
    exit(0 if success else 1)