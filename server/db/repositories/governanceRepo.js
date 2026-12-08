import {
  formatTodayDisplay,
  mapAnnouncementRow,
  mapNotificationRow,
  mapPolicyRow,
  parseJsonSafe,
} from '../mappers.js';

export function createGovernanceRepository(driver) {
  return {
    async postAnnouncement({ title, tag = 'HR Notice', body }) {
      const ts = Date.now();
      const annId = `ann-${ts}`;
      const notId = `n-${ts}`;
      const nowIso = new Date().toISOString();
      const dateLabel = formatTodayDisplay();

      return driver.tx(async (tx) => {
        await tx.run(
          `INSERT INTO announcements (id, title, tag, body, notice_date, created_at)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [annId, title.trim(), tag, body.trim(), dateLabel, nowIso]
        );
        await tx.run(
          `INSERT INTO notifications (id, title, time_label, unread, created_at)
           VALUES ($1, $2, 'Just now', $3, $4)`,
          [notId, `Announcement: ${title.trim()}`, true, nowIso]
        );

        const announcement = mapAnnouncementRow(
          await tx.get('SELECT * FROM announcements WHERE id = $1', [annId])
        );
        const notification = mapNotificationRow(
          await tx.get('SELECT * FROM notifications WHERE id = $1', [notId])
        );
        return { announcement, notification };
      });
    },

    async createPolicy({
      id = `pol-${Date.now()}`,
      title,
      category = 'Conduct',
      iconKey = 'conduct',
      isNew = true,
      summary,
      pdfName = '',
      points = [],
    }) {
      const nowIso = new Date().toISOString();
      const updatedLabel = formatTodayDisplay();

      await driver.run(
        `INSERT INTO policies (id, title, category, icon_key, is_new, updated_label, summary, pdf_name, points, acknowledged_by, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, '[]', $10)`,
        [
          id,
          title.trim(),
          category,
          iconKey,
          Boolean(isNew),
          updatedLabel,
          summary.trim(),
          pdfName,
          JSON.stringify(points),
          nowIso,
        ]
      );
      const created = await driver.get('SELECT * FROM policies WHERE id = $1', [id]);
      return mapPolicyRow(created);
    },

    async updatePolicy(id, { title, category, iconKey, isNew, summary, pdfName, points }) {
      const existing = await driver.get('SELECT * FROM policies WHERE id = $1', [id]);
      if (!existing) return null;

      const updatedLabel = formatTodayDisplay();
      await driver.run(
        `UPDATE policies
         SET title = $2,
             category = $3,
             icon_key = $4,
             is_new = $5,
             updated_label = $6,
             summary = $7,
             pdf_name = $8,
             points = $9
         WHERE id = $1`,
        [
          id,
          title !== undefined ? title.trim() : existing.title,
          category !== undefined ? category : existing.category,
          iconKey !== undefined ? iconKey : existing.icon_key,
          typeof isNew === 'boolean' ? isNew : Boolean(existing.is_new),
          updatedLabel,
          summary !== undefined ? summary.trim() : existing.summary,
          pdfName !== undefined ? pdfName : existing.pdf_name,
          Array.isArray(points)
            ? JSON.stringify(points)
            : typeof existing.points === 'string'
            ? existing.points
            : JSON.stringify(existing.points || []),
        ]
      );

      const updated = await driver.get('SELECT * FROM policies WHERE id = $1', [id]);
      return mapPolicyRow(updated);
    },

    async deletePolicy(id) {
      await driver.run('DELETE FROM policies WHERE id = $1', [id]);
      return { deletedId: id };
    },

    async toggleAcknowledgePolicy(id, employeeId = 'EMP1001') {
      return driver.tx(async (tx) => {
        const existing = await tx.get('SELECT * FROM policies WHERE id = $1', [id]);
        if (!existing) return null;

        const currentAck = parseJsonSafe(existing.acknowledged_by, []);
        const alreadyAck = currentAck.includes(employeeId);
        const nextAck = alreadyAck
          ? currentAck.filter((item) => item !== employeeId)
          : [...currentAck, employeeId];

        await tx.run('UPDATE policies SET acknowledged_by = $2 WHERE id = $1', [
          id,
          JSON.stringify(nextAck),
        ]);

        const updated = await tx.get('SELECT * FROM policies WHERE id = $1', [id]);
        return {
          policy: mapPolicyRow(updated),
          acknowledged: !alreadyAck,
        };
      });
    },

    async uploadPolicyPdf(id, pdfName) {
      const existing = await driver.get('SELECT * FROM policies WHERE id = $1', [id]);
      if (!existing) return null;

      await driver.run(
        `UPDATE policies
         SET pdf_name = $2, updated_label = $3, is_new = $4
         WHERE id = $1`,
        [id, pdfName, formatTodayDisplay(), true]
      );
      const updated = await driver.get('SELECT * FROM policies WHERE id = $1', [id]);
      return mapPolicyRow(updated);
    },

    async markAllNotificationsRead() {
      await driver.run('UPDATE notifications SET unread = $1', [false]);
      return { ok: true };
    },

    async saveSetting(key, value) {
      const nowIso = new Date().toISOString();
      await driver.run(
        `INSERT INTO app_settings (key, value, updated_at)
         VALUES ($1, $2, $3)
         ON CONFLICT (key)
         DO UPDATE SET value = $2, updated_at = $3`,
        [key, JSON.stringify(value || {}), nowIso]
      );
      return { key, value };
    },
  };
}
