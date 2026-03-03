import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as forge from 'node-forge';
import * as crypto from 'crypto';

@Injectable()
export class CryptoService {
  private readonly encryptionSecret: string;
  private readonly algorithm = 'aes-256-cbc';

  constructor(private configService: ConfigService) {
    const secret = this.configService.get<string>('PRIVATE_KEY_ENCRYPTION_SECRET');
    if (!secret) {
      throw new InternalServerErrorException('PRIVATE_KEY_ENCRYPTION_SECRET is not defined');
    }
    this.encryptionSecret = secret;
  }

  // --- Symmetric Encryption for Private Keys ---

  encryptPrivateKey(privateKeyPem: string): string {
    const iv = crypto.randomBytes(16);
    const key = crypto.scryptSync(this.encryptionSecret, 'salt', 32);
    const cipher = crypto.createCipheriv(this.algorithm, key, iv);
    let encrypted = cipher.update(privateKeyPem, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return `${iv.toString('hex')}:${encrypted}`;
  }

  decryptPrivateKey(encryptedData: string): string {
    const [ivHex, encryptedText] = encryptedData.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const key = crypto.scryptSync(this.encryptionSecret, 'salt', 32);
    const decipher = crypto.createDecipheriv(this.algorithm, key, iv);
    let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }

  // --- Key and Certificate Operations ---

  generateKeyPair(bits: number = 2048): forge.pki.rsa.KeyPair {
    return forge.pki.rsa.generateKeyPair(bits);
  }

  privateKeyToPem(privateKey: forge.pki.rsa.PrivateKey): string {
    return forge.pki.privateKeyToPem(privateKey);
  }

  publicKeyToPem(publicKey: forge.pki.rsa.PublicKey): string {
    return forge.pki.publicKeyToPem(publicKey);
  }

  pemToPrivateKey(pem: string): forge.pki.rsa.PrivateKey {
    return forge.pki.privateKeyFromPem(pem);
  }

  pemToPublicKey(pem: string): forge.pki.rsa.PublicKey {
    return forge.pki.publicKeyFromPem(pem);
  }

  createRootCa(
    commonName: string,
    organization: string,
    country: string,
    validityDays: number = 3650,
  ): { certPem: string; privateKeyPem: string } {
    const keys = this.generateKeyPair(4096);
    const cert = forge.pki.createCertificate();
    
    cert.publicKey = keys.publicKey;
    cert.serialNumber = this.generateSerialNumber();
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setDate(cert.validity.notBefore.getDate() + validityDays);

    const attrs = [
      { name: 'commonName', value: commonName },
      { name: 'countryName', value: country },
      { name: 'organizationName', value: organization },
    ];
    
    cert.setSubject(attrs);
    cert.setIssuer(attrs);
    
    cert.setExtensions([
      { name: 'basicConstraints', cA: true, critical: true },
      { name: 'keyUsage', keyCertSign: true, digitalSignature: true, nonRepudiation: true, keyEncipherment: true, dataEncipherment: true, critical: true },
      { name: 'subjectKeyIdentifier' },
    ]);

    // Self-sign
    cert.sign(keys.privateKey, forge.md.sha256.create());

    return {
      certPem: forge.pki.certificateToPem(cert),
      privateKeyPem: forge.pki.privateKeyToPem(keys.privateKey),
    };
  }

  createCsr(
    commonName: string,
    organization: string,
    country: string,
    privateKey: forge.pki.rsa.PrivateKey,
  ): string {
    const csr = forge.pki.createCertificationRequest();
    csr.publicKey = forge.pki.setRsaPublicKey(privateKey.n, privateKey.e);
    csr.setSubject([
      { name: 'commonName', value: commonName },
      { name: 'countryName', value: country },
      { name: 'organizationName', value: organization },
    ]);
    
    csr.sign(privateKey, forge.md.sha256.create());
    return forge.pki.certificationRequestToPem(csr);
  }

  signCert(
    csrPem: string,
    caCertPem: string,
    caPrivateKeyPem: string,
    validityDays: number = 365,
    extensions: any[] = [],
  ): string {
    const csr = forge.pki.certificationRequestFromPem(csrPem);
    const caCert = forge.pki.certificateFromPem(caCertPem);
    const caPrivateKey = forge.pki.privateKeyFromPem(caPrivateKeyPem);

    if (!csr.verify()) {
      throw new Error('CSR verification failed');
    }

    const cert = forge.pki.createCertificate();
    cert.serialNumber = this.generateSerialNumber();
    if (!csr.publicKey) {
      throw new Error('CSR public key is missing');
    }
    cert.publicKey = csr.publicKey as forge.pki.rsa.PublicKey;
    cert.validity.notBefore = new Date();
    cert.validity.notAfter = new Date();
    cert.validity.notAfter.setDate(cert.validity.notBefore.getDate() + validityDays);

    cert.setSubject(csr.subject.attributes);
    cert.setIssuer(caCert.subject.attributes);
    
    if (extensions.length === 0) {
      // Default extensions for client/server auth
      extensions = [
        { name: 'basicConstraints', cA: false },
        { name: 'keyUsage', digitalSignature: true, keyEncipherment: true },
        { name: 'extKeyUsage', serverAuth: true, clientAuth: true },
        { name: 'subjectKeyIdentifier' },
        { name: 'authorityKeyIdentifier', keyIdentifier: (caCert as any).generateSubjectKeyIdentifier().getBytes() },
      ];
    }
    cert.setExtensions(extensions);

    cert.sign(caPrivateKey, forge.md.sha256.create());
    return forge.pki.certificateToPem(cert);
  }

  pemToDer(pem: string): Buffer {
    const cert = forge.pki.certificateFromPem(pem);
    const der = forge.asn1.toDer(forge.pki.certificateToAsn1(cert)).getBytes();
    return Buffer.from(der, 'binary');
  }

  private generateSerialNumber(): string {
    return Math.floor(Math.random() * 1000000000).toString();
  }

  createCrl(
    caCertPem: string,
    caPrivateKeyPem: string,
    revokedCertificates: { serialNumber: string; revocationDate: Date; reason?: string }[],
    nextUpdateDays: number = 7,
  ): string {
    const caCert = forge.pki.certificateFromPem(caCertPem);
    const caPrivateKey = forge.pki.privateKeyFromPem(caPrivateKeyPem);

    const crl = (forge.pki as any).createCRL();
    crl.issuerName = caCert.subject.attributes;
    crl.lastUpdate = new Date();
    crl.nextUpdate = new Date();
    crl.nextUpdate.setDate(crl.lastUpdate.getDate() + nextUpdateDays);

    for (const cert of revokedCertificates) {
      crl.revoke(cert.serialNumber, cert.revocationDate);
    }

    crl.sign(caPrivateKey, forge.md.sha256.create());
    return (forge.pki as any).crlToPem(crl);
  }
}
