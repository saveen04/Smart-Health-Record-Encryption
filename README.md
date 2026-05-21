# Smart Health Record Encryption System (VaultHealth)

A high-security, multi-service medical record management system featuring end-to-end encryption using AES-256 and RSA-2048.

## 🏗️ Architecture

```text
[ Frontend: Next.js ] --(JWT)--> [ Gateway: Node.js (Express) ] --(Internal)--> [ Security: FastAPI ]
      |                                   |                                        |
      |                                   |--- [ Database: MongoDB ]               |--- [ Crypto: AES-GCM & RSA ]
      |                                   |
      `---------------------------------> [ Storage: Local Encrypted Vault ]
```

### Encryption Flow:
1. **Patient Upload**: File sent to Node.js Gateway.
2. **Key Generation**: Python Service generates a random 256-bit AES key for the file.
3. **Double Encryption**: 
   - File is encrypted with AES-256-GCM.
   - AES key is encrypted with Patient's RSA Public Key.
4. **Storage**: Node.js stores the encrypted file and the encrypted key metadata in MongoDB.

## 🚀 Setup Instructions

### 1. Prerequisites
- Node.js (v18+)
- Python (3.9+)
- MongoDB (Running locally or Atlas)

### 2. Backend - FastAPI (Security Service)
```bash
cd backend-fastapi
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows
pip install -r requirements.txt
python main.py
```
*Runs on http://localhost:8000*

### 3. Backend - Node.js (Gateway)
```bash
cd backend-node
npm install
cp .env.example .env
# Edit .env with your MongoDB URI
npm start
```
*Runs on http://localhost:5000*

### 4. Frontend - Next.js
```bash
cd frontend
npm install
npm run dev
```
*Runs on http://localhost:3000*

## 📁 Project Structure
- `/frontend`: Next.js 15+ application with premium Glassmorphism UI.
- `/backend-node`: Express API handling Auth, Records, and Proxying.
- `/backend-fastapi`: Python service for intensive cryptographic operations.
- `/backend-node/encrypted_vault`: Local storage for encrypted files.

## 🛡️ Security Features
- **AES-256-GCM**: Authenticated encryption for health records.
- **RSA-2048**: Asymmetric encryption for secure key exchange.
- **SHA-256**: Integrity hashing to prevent record tampering.
- **RBAC**: Strict Role-Based Access Control (Patient, Doctor, Admin).
- **Audit Logs**: Every access attempt is logged with timestamp and user ID.
