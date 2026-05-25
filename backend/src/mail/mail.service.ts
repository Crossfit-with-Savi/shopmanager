import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private readonly config: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host:   this.config.get('MAIL_HOST', 'smtp.gmail.com'),
      port:   parseInt(this.config.get('MAIL_PORT', '587')),
      secure: false,
      auth: {
        user: this.config.get('MAIL_USER'),
        pass: this.config.get('MAIL_PASS'),
      },
    });
  }

  async sendOrderConfirmation(orderId: number): Promise<void> {
    try {
      const mailUser = this.config.get('MAIL_USER');
      if (!mailUser) {
        this.logger.warn('Mail not configured, skipping order confirmation email');
        return;
      }

      await this.transporter.sendMail({
        from: this.config.get('MAIL_FROM', 'noreply@shop.com'),
        to: mailUser, // In production send to customer email
        subject: `Konfirmim Porosie - #ORD-${orderId}`,
        html: `
          <div style="font-family: Arial; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1a56db;">✅ Porosia u Konfirmua</h2>
            <p>Porosia juaj <strong>#ORD-${orderId}</strong> u pranua me sukses!</p>
            <p>Do t'ju kontaktojmë së shpejti për detajet e dorëzimit.</p>
            <hr>
            <p style="color: #666; font-size: 12px;">Shop Management System</p>
          </div>
        `,
      });

      this.logger.log(`Order confirmation email sent for order #${orderId}`);
    } catch (error) {
      this.logger.error(`Failed to send order confirmation: ${error.message}`);
    }
  }

  async sendLowStockAlert(productName: string, currentStock: number): Promise<void> {
    try {
      const mailUser = this.config.get('MAIL_USER');
      if (!mailUser) return;

      await this.transporter.sendMail({
        from: this.config.get('MAIL_FROM', 'noreply@shop.com'),
        to: mailUser,
        subject: `⚠️ Stok i Ulët: ${productName}`,
        html: `
          <div style="font-family: Arial; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #e02424;">⚠️ Paralajmërim Stoku</h2>
            <p>Produkti <strong>${productName}</strong> ka stok të ulët!</p>
            <p>Stoku aktual: <strong style="color:red">${currentStock} njësi</strong></p>
            <p>Ju lutemi plotësoni stokun sa më shpejt.</p>
          </div>
        `,
      });
    } catch (error) {
      this.logger.error(`Failed to send low stock alert: ${error.message}`);
    }
  }
}
