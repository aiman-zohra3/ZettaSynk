"""Quick test for CRM API endpoints"""
import subprocess
import time
import urllib.request
import json
import sys
import os
import signal

def test_crm_endpoints():
    """Test CRM endpoints"""
    # Start server
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    
    server = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"],
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        preexec_fn=os.setsid
    )
    
    try:
        # Wait for server to be ready
        print("Waiting for server to start...")
        for i in range(40):
            try:
                urllib.request.urlopen("http://localhost:8000/docs", timeout=2)
                print(f"Server ready after {i+1} seconds!")
                break
            except:
                time.sleep(1)
        else:
            print("Server failed to start in 40 seconds")
            # Print server output for debugging
            server.terminate()
            out = server.stdout.read().decode()
            print(f"Server output:\n{out[-2000:]}")
            return
        
        # Test endpoints
        endpoints = ['stats', 'stages', 'contacts?limit=3', 'leads?limit=3']
        for ep in endpoints:
            url = f'http://localhost:8000/api/v1/crm/{ep}'
            print(f'\n{"="*60}')
            print(f'ENDPOINT: /api/v1/crm/{ep}')
            print(f'{"="*60}')
            t0 = time.time()
            try:
                req = urllib.request.urlopen(url, timeout=60)
                data = json.loads(req.read())
                elapsed = time.time() - t0
                print(f'⏱️  Response time: {elapsed:.1f}s')
                print(json.dumps(data, indent=2, default=str)[:2000])
            except urllib.error.HTTPError as e:
                elapsed = time.time() - t0
                print(f'⏱️  Response time: {elapsed:.1f}s')
                print(f'HTTP ERROR {e.code}: {e.reason}')
                print(e.read().decode()[:500])
            except Exception as e:
                elapsed = time.time() - t0
                print(f'⏱️  Response time: {elapsed:.1f}s')
                print(f'ERROR: {e}')
        
        print("\n\n✅ All tests completed!")
    finally:
        # Kill server
        os.killpg(os.getpgid(server.pid), signal.SIGTERM)
        server.wait()
        print("Server stopped.")

if __name__ == "__main__":
    test_crm_endpoints()
