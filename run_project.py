import subprocess
import time
import sys
import os
import signal

def run():
    print("=" * 60)
    print("            EstateAI - MASTER STARTUP RUNNER            ")
    print("=" * 60)

    # Step 1: Database Seeding & Model Pre-training
    print("\n[Step 1/3] Initializing SQLite database & pre-training models...")
    try:
        # Run seeder synchronously
        subprocess.run(
            [sys.executable, "seed.py"],
            cwd="backend",
            check=True
        )
        print("[OK] Database seeded and ML/DL models pre-trained successfully!")
    except Exception as e:
        print(f"[ERROR] Error seeding database: {e}")
        print("Please check your python installation and try again.")
        sys.exit(1)

    # Step 2: Start FastAPI Backend Server
    print("\n[Step 2/3] Booting Python FastAPI Backend Server on port 8000...")
    backend_cmd = [
        sys.executable, "-m", "uvicorn", "app.main:app", 
        "--host", "127.0.0.1", 
        "--port", "8000"
    ]
    try:
        backend_proc = subprocess.Popen(
            backend_cmd,
            cwd="backend"
        )
        print("[OK] Backend server process started!")
    except Exception as e:
        print(f"[ERROR] Failed to start Backend: {e}")
        sys.exit(1)

    # Wait 2 seconds for backend to start up
    time.sleep(2)

    # Step 3: Start Vite React Frontend Server
    print("\n[Step 3/3] Booting Vite React Frontend Dev Server...")
    # Using shell=True for windows npm resolution
    frontend_proc = subprocess.Popen(
        "npm run dev",
        shell=True,
        cwd="frontend"
    )
    print("[OK] Frontend dev server process started!")

    print("\n" + "=" * 60)
    print("[+] EstateAI Platform is now running!")
    print("=" * 60)
    print("  Frontend Portal:  http://localhost:5173")
    print("  Backend APIs:     http://localhost:8000")
    print("\n  Pre-seeded Test Accounts (Password: password123):")
    print("    1. Priya Sharma (Starter, Pune):    priya_starter")
    print("    2. Rahul Deshmukh (Family, Blr):    rahul_family")
    print("    3. Roy Malhotra (Investor, Blr):    roy_investor")
    print("=" * 60)
    print("Press Ctrl+C to terminate both servers and exit.")
    print("=" * 60 + "\n")

    try:
        while True:
            # Check if subprocesses are still running
            if backend_proc.poll() is not None:
                print("[ERROR] Backend server crashed or stopped.")
                break
            if frontend_proc.poll() is not None:
                print("[ERROR] Frontend dev server stopped.")
                break
            time.sleep(1)
    except KeyboardInterrupt:
        print("\n\n[Shutdown] Stopping servers...")
    finally:
        # Gracefully kill subprocesses
        try:
            print("Terminating backend...")
            backend_proc.terminate()
            backend_proc.wait(timeout=2)
        except Exception:
            pass
            
        try:
            print("Terminating frontend...")
            if os.name == "nt":
                # Windows taskkill to clean up npm shell/node child processes
                subprocess.run(f"taskkill /F /T /PID {frontend_proc.pid}", shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            else:
                frontend_proc.terminate()
                frontend_proc.wait(timeout=2)
        except Exception:
            pass
            
        print("\n[Shutdown Done] Goodbye!")

if __name__ == "__main__":
    run()
