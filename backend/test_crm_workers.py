"""Test CRM endpoints with multiple workers"""
import subprocess
import time
import urllib.request
import json
import sys
import os
import signal

def test_single_endpoint(ep):
    """Test a single endpoint"""
    url = f'http://localhost:8000/api/v1/crm/{ep}'
    print(f'\nEndpoint: /api/v1/crm/{ep}')
    t0 = time.time()
    try:
        req = urllib.request.urlopen(url, timeout=90)
        data = json.loads(req.read())
        elapsed = time.time() - t0
        print(f'  ✅ {elapsed:.1f}s - Response size: {len(json.dumps(data))} chars')
        # Print summary
        if 'data' in data:
            d = data['data']
            if isinstance(d, list):
                print(f'  Records: {len(d)}')
                if d:
                    print(f'  First: {json.dumps(d[0], default=str)[:200]}')
            elif isinstance(d, dict):
                print(f'  Keys: {list(d.keys())}')
        return True
    except Exception as e:
        elapsed = time.time() - t0
        print(f'  ❌ {elapsed:.1f}s - ERROR: {e}')
        return False

def main():
    os.chdir(os.path.dirname(os.path.abspath(__file__)))

    server = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"],
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        preexec_fn=os.setsid
    )

    try:
        print("Waiting for server...")
        for i in range(40):
            try:
                urllib.request.urlopen("http://localhost:8000/docs", timeout=2)
                print(f"Server ready after {i+1}s!")
                break
            except:
                time.sleep(1)
        else:
            print("Server failed to start")
            server.terminate()
            print(server.stdout.read().decode()[-2000:])
            return

        # Test each endpoint individually
        for ep in ['contacts?limit=3', 'leads?limit=3', 'stages', 'stats']:
            test_single_endpoint(ep)

        print("\nDone!")
    finally:
        os.killpg(os.getpgid(server.pid), signal.SIGTERM)
        server.wait(timeout=5)

if __name__ == "__main__":
    main()
