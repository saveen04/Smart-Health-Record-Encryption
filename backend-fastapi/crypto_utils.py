import os
import hashlib
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

class CryptoEngine:
    @staticmethod
    def generate_sha256(data: bytes) -> str:
        return hashlib.sha256(data).hexdigest()

    @staticmethod
    def encrypt_file(file_data: bytes, public_key_pem: bytes):
        # 1. Generate a random 256-bit AES key and a 12-byte nonce
        aes_key = AESGCM.generate_key(bit_length=256)
        nonce = os.urandom(12)
        
        # 2. Encrypt the file data using AES-GCM
        aesgcm = AESGCM(aes_key)
        encrypted_data = aesgcm.encrypt(nonce, file_data, None)
        
        # 3. Encrypt the AES key with the RSA Public Key
        public_key = serialization.load_pem_public_key(public_key_pem)
        encrypted_aes_key = public_key.encrypt(
            aes_key,
            padding.OAEP(
                mgf=padding.MGF1(algorithm=hashes.SHA256()),
                algorithm=hashes.SHA256(),
                label=None
            )
        )
        
        return {
            "encrypted_data": encrypted_data,
            "encrypted_aes_key": encrypted_aes_key,
            "nonce": nonce,
            "hash": CryptoEngine.generate_sha256(file_data)
        }

    @staticmethod
    def decrypt_file(encrypted_data: bytes, encrypted_aes_key: bytes, nonce: bytes, private_key_pem: bytes):
        # 1. Decrypt the AES key with the RSA Private Key
        private_key = serialization.load_pem_private_key(private_key_pem, password=None)
        aes_key = private_key.decrypt(
            encrypted_aes_key,
            padding.OAEP(
                mgf=padding.MGF1(algorithm=hashes.SHA256()),
                algorithm=hashes.SHA256(),
                label=None
            )
        )
        
        # 2. Decrypt the file data using AES-GCM
        aesgcm = AESGCM(aes_key)
        decrypted_data = aesgcm.decrypt(nonce, encrypted_data, None)
        
        return decrypted_data
