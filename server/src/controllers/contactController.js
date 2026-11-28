import { ContactMessage } from '../models/ContactMessage.js';
import { isValidEmail } from '../validators/index.js';

export const contactController = {
  /**
   * Public: Submit contact message
   */
  async submitMessage(req, res) {
    try {
      const { name, email, subject, message } = req.body;

      if (!name || !email || !subject || !message) {
        return res.status(400).json({
          success: false,
          message: 'All fields (name, email, subject, message) are required.'
        });
      }

      if (!isValidEmail(email)) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid email address.'
        });
      }

      const msg = await ContactMessage.create({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        subject: subject.trim(),
        message: message.trim(),
        ipAddress: req.ip || ''
      });

      return res.status(201).json({
        success: true,
        message: 'Thank you for reaching out to AWS SBG AIMT! We have received your message.'
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: List messages
   */
  async adminListMessages(req, res) {
    try {
      const { filter, search, page = 1, limit = 50 } = req.query;
      const query = {};

      if (filter === 'unread') query.isRead = false;
      if (filter === 'archived') query.isArchived = true;
      else query.isArchived = false;

      if (search && search.trim() !== '') {
        const regex = new RegExp(search.trim(), 'i');
        query.$or = [{ name: regex }, { email: regex }, { subject: regex }, { message: regex }];
      }

      const messages = await ContactMessage.find(query).sort({ createdAt: -1 });
      const unreadCount = await ContactMessage.countDocuments({ isRead: false, isArchived: false });

      return res.status(200).json({ success: true, count: messages.length, unreadCount, messages });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Mark message as read/unread
   */
  async adminToggleRead(req, res) {
    try {
      const { id } = req.params;
      const { isRead } = req.body;
      const msg = await ContactMessage.findByIdAndUpdate(id, { isRead }, { new: true });
      return res.status(200).json({ success: true, message: 'Message updated', msg });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Archive message
   */
  async adminArchive(req, res) {
    try {
      const { id } = req.params;
      const msg = await ContactMessage.findByIdAndUpdate(id, { isArchived: true }, { new: true });
      return res.status(200).json({ success: true, message: 'Message archived', msg });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Delete message
   */
  async adminDelete(req, res) {
    try {
      const { id } = req.params;
      await ContactMessage.findByIdAndDelete(id);
      return res.status(200).json({ success: true, message: 'Message deleted' });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  },

  /**
   * Admin: Export messages to CSV
   */
  async adminExportCSV(req, res) {
    try {
      const messages = await ContactMessage.find().sort({ createdAt: -1 }).lean();
      let csv = 'Name,Email,Subject,Message,Read Status,Received At\n';
      for (const m of messages) {
        const row = [
          `"${(m.name || '').replace(/"/g, '""')}"`,
          `"${(m.email || '').replace(/"/g, '""')}"`,
          `"${(m.subject || '').replace(/"/g, '""')}"`,
          `"${(m.message || '').replace(/"/g, '""')}"`,
          m.isRead ? 'Read' : 'Unread',
          m.createdAt ? new Date(m.createdAt).toISOString() : ''
        ];
        csv += row.join(',') + '\n';
      }

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="contact_messages_export.csv"');
      return res.send(csv);
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
};
