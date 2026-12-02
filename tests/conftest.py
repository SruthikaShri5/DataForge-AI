import sys, os

# Make backend importable
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

# Minimal env so config doesn't fail
os.environ.setdefault('DATABASE_URL', 'sqlite+aiosqlite:///./dataforge_test.db')
os.environ.setdefault('JWT_SECRET',   'test-secret-key-32-chars-minimum!!')
