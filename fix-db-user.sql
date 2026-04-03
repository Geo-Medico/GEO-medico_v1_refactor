CREATE USER healthcare WITH PASSWORD 'healthcare123';
GRANT ALL PRIVILEGES ON DATABASE healthcaredb TO healthcare;
ALTER USER healthcare CREATEDB;
GRANT ALL ON SCHEMA public TO healthcare;
