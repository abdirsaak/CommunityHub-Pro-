import os
from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_bcrypt import Bcrypt
from flask_jwt_extended import JWTManager
from flask_cors import CORS
from datetime import timedelta

db = SQLAlchemy()
bcrypt = Bcrypt()
jwt = JWTManager()

def create_app():
    app = Flask(__name__, static_folder='../uploads', static_url_path='/uploads')
    app.url_map.strict_slashes = False  # Prevent trailing slash redirects
    app.config['SECRET_KEY'] = 'your-secret-key-change-this'
    app.config['SQLALCHEMY_DATABASE_URI'] = 'mysql+pymysql://root:abdicanab25@localhost/trible'
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['JWT_SECRET_KEY'] = 'jwt-secret-key-change-this'
    app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(minutes=30)  # Set token expiration to 30 minutes
    app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max for file uploads

    db.init_app(app)
    bcrypt.init_app(app)
    jwt.init_app(app)
    
    # CORS configuration to handle preflight requests properly
    CORS(app, 
         origins=["http://localhost:5173", "http://localhost:5174", "http://127.0.0.1:5173", "http://127.0.0.1:5174"],
         methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
         allow_headers=["Content-Type", "Authorization", "Accept", "Origin", "X-Requested-With"],
         supports_credentials=False,
         expose_headers=["Content-Range", "X-Content-Range"],
         max_age=86400  # Cache preflight for 24 hours
    )

    from app.routes.auth import auth_bp as auth
    from app.routes.members import members_bp as members
    from app.routes.properties import properties_bp as properties
    from app.routes.contributions import contributions_bp as contributions
    from app.routes.dashboard import dashboard_bp as dashboard
    from app.routes.communication import communication_bp as communication
    from app.routes.admin import admin_bp as admin
    
    app.register_blueprint(auth)
    app.register_blueprint(members)
    app.register_blueprint(properties)
    app.register_blueprint(contributions)
    app.register_blueprint(dashboard)
    app.register_blueprint(communication)
    app.register_blueprint(admin)

    return app