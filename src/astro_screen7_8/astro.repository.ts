import { astroPool } from './astro.db';

export class AstroRepository {

  // ==========================================
  // 1. CREATE ASTROLOGER
  // ==========================================

  async createAstrologer(data: any) {

    const client = await astroPool.connect();

    try {

      await client.query('BEGIN');

      const query = `
        INSERT INTO astrologers (
          name,
          specialty,
          experience_years,
          languages,
          city,
          level,
          payout_per_min,
          status,
          profile_image
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
        RETURNING *
      `;

      const values = [
        data.name,
        data.specialty || 'Vedic Astrology',
        data.experience_years ?? 0,
        data.languages || 'HI, EN',
        data.city || 'Bengaluru',
        data.level || 'Associate',
        data.payout_per_min ?? 4.00,
        data.status || 'Pending verification',
        data.profile_image || null
      ];

      const result = await client.query(query, values);

      const newAstro = result.rows[0];

      if (
        newAstro.status &&
        newAstro.status.includes('Pending')
      ) {

        // Placeholder document records only.
        // Actual document files must be uploaded separately.

        await client.query(
          `
          INSERT INTO applicant_documents (
            astrologer_id,
            doc_type,
            file_name,
            file_size
          )
          VALUES
          (
            $1,
            'Government ID (PAN)',
            $2,
            '1.2 MB'
          ),
          (
            $1,
            'Jyotish Acharya Certificate',
            $3,
            '840 KB'
          )
          `,
          [
            newAstro.id,

            `pan_${newAstro.name
              .toLowerCase()
              .replace(/\s+/g, '_')}.pdf`,

            `cert_${newAstro.name
              .toLowerCase()
              .replace(/\s+/g, '_')}.jpg`
          ]
        );
      }

      await client.query('COMMIT');

      return newAstro;

    } catch (error) {

      await client.query('ROLLBACK');

      throw error;

    } finally {

      client.release();

    }
  }

  // ==========================================
  // 2. GET ALL ASTROLOGERS
  // ==========================================

  async findAll(status?: string, search?: string) {

    let query = `
      SELECT *
      FROM astrologers
      WHERE 1=1
    `;

    const values: any[] = [];

    if (status && status !== 'All') {

      values.push(status);

      query += ` AND status = $${values.length}`;
    }

    if (search) {

      values.push(`%${search}%`);

      query += ` AND name ILIKE $${values.length}`;
    }

    query += ' ORDER BY id ASC';

    const result = await astroPool.query(
      query,
      values
    );

    return result.rows;
  }

  // ==========================================
  // 3. GET ASTROLOGER BY ID
  // ==========================================

  async findById(id: number) {

    const result = await astroPool.query(
      `
      SELECT *
      FROM astrologers
      WHERE id = $1
      `,
      [id]
    );

    return result.rows[0];
  }

  // ==========================================
  // 4. PROMOTE ASTROLOGER
  // ==========================================

  async promote(id: number) {

    const result = await astroPool.query(
      `
      UPDATE astrologers
      SET level = 'Expert'
      WHERE id = $1
      RETURNING *
      `,
      [id]
    );

    return result.rows[0];
  }

  // ==========================================
  // 5. SUSPEND ASTROLOGER
  // ==========================================

  async suspend(id: number) {

    const result = await astroPool.query(
      `
      UPDATE astrologers
      SET status = 'Suspended'
      WHERE id = $1
      RETURNING *
      `,
      [id]
    );

    return result.rows[0];
  }

  // ==========================================
  // 6. DELETE ASTROLOGER
  // ==========================================

  async deleteById(id: number) {

    const result = await astroPool.query(
      `
      DELETE FROM astrologers
      WHERE id = $1
      RETURNING *
      `,
      [id]
    );

    return result.rows[0];
  }

  // ==========================================
  // 7. APPLICANT DOCUMENTS
  // ==========================================

  async findDocumentsByAstroId(astroId: number) {

    const result = await astroPool.query(
      `
      SELECT *
      FROM applicant_documents
      WHERE astrologer_id = $1
      ORDER BY id ASC
      `,
      [astroId]
    );

    return result.rows;
  }

  // ==========================================
  // 8. VERIFY DOCUMENT
  // ==========================================

  async updateDocumentStatus(
    docId: number,
    status: 'Verified' | 'Rejected'
  ) {

    const result = await astroPool.query(
      `
      UPDATE applicant_documents
      SET verification_status = $1
      WHERE id = $2
      RETURNING *
      `,
      [status, docId]
    );

    return result.rows[0];
  }

  // ==========================================
  // 9. APPLICANT APPROVE / REJECT
  // ==========================================

  async updateApplicantDecision(
    id: number,
    decisionData: {
      status: string;
      level?: string;
      payout_per_min?: number;
      rejection_reason?: string;
      reason?: string;
    }
  ) {

    const rejectionReason =
      decisionData.status === 'Rejected'
        ? (
            decisionData.rejection_reason ||
            decisionData.reason ||
            null
          )
        : null;

    const result = await astroPool.query(
      `
      UPDATE astrologers
      SET
        status = $1,

        level = COALESCE($2, level),

        payout_per_min =
          COALESCE($3, payout_per_min),

        rejection_reason = $4,

        priority_score =
          CASE
            WHEN $1 = 'Active'
              AND priority_score = 0
            THEN 75
            ELSE priority_score
          END

      WHERE id = $5
      RETURNING *
      `,
      [
        decisionData.status,
        decisionData.level ?? null,
        decisionData.payout_per_min ?? null,
        rejectionReason,
        id
      ]
    );

    return result.rows[0];
  }

  // ==========================================
  // 10. GET RANKING DATA
  // ==========================================

  async getRankingData(tab: string = 'priority') {

    let orderBy = 'priority_score DESC';

    if (tab === 'top_rated') {
      orderBy = 'rating DESC';
    }

    if (tab === 'most_consulted') {
      orderBy = 'total_calls DESC';
    }

    const weights = await astroPool.query(
      `
      SELECT *
      FROM ranking_weights
      ORDER BY id DESC
      LIMIT 1
      `
    );

    const alerts = await astroPool.query(
      `
      SELECT *
      FROM ranking_alerts
      WHERE is_resolved = FALSE
      ORDER BY id ASC
      `
    );

    const astrologers = await astroPool.query(
      `
      SELECT *
      FROM astrologers
      WHERE status = 'Active'
      ORDER BY ${orderBy}
      `
    );

    return {

      weights: weights.rows[0] || {
        rating_weight: 40,
        avg_min_weight: 20,
        calls_weight: 20,
        repeat_weight: 20
      },

      alerts: alerts.rows,

      astrologers: astrologers.rows

    };
  }

  // ==========================================
  // 11. UPDATE RANKING WEIGHTS
  // ==========================================

  async saveWeightsAndRecalculate(weights: {
    rating_weight: number;
    avg_min_weight: number;
    calls_weight: number;
    repeat_weight: number;
  }) {

    const client = await astroPool.connect();

    try {

      await client.query('BEGIN');

      const check = await client.query(
        `
        SELECT *
        FROM ranking_weights
        ORDER BY id DESC
        LIMIT 1
        FOR UPDATE
        `
      );

      const values = [
        weights.rating_weight,
        weights.avg_min_weight,
        weights.calls_weight,
        weights.repeat_weight
      ];

      let savedWeights;

      if (check.rows.length === 0) {

        savedWeights = await client.query(
          `
          INSERT INTO ranking_weights (
            rating_weight,
            avg_min_weight,
            calls_weight,
            repeat_weight
          )
          VALUES ($1,$2,$3,$4)
          RETURNING *
          `,
          values
        );

      } else {

        savedWeights = await client.query(
          `
          UPDATE ranking_weights
          SET
            rating_weight = $1,
            avg_min_weight = $2,
            calls_weight = $3,
            repeat_weight = $4
          WHERE id = $5
          RETURNING *
          `,
          [
            ...values,
            check.rows[0].id
          ]
        );
      }

      await client.query(
        `
        UPDATE astrologers
        SET priority_score = ROUND(

          (
            COALESCE(rating, 0) / 5.0
          ) * $1

          +

          LEAST(
            COALESCE(avg_mins, 0) / 10.0,
            1.0
          ) * $2

          +

          LEAST(
            COALESCE(total_calls, 0) / 1500.0,
            1.0
          ) * $3

          +

          (
            COALESCE(repeat_percentage, 0) / 100.0
          ) * $4

        )
        WHERE status = 'Active'
        `,
        values
      );

      await client.query('COMMIT');

      return savedWeights.rows[0];

    } catch (error) {

      await client.query('ROLLBACK');

      throw error;

    } finally {

      client.release();

    }
  }

  // ==========================================
  // 12. UPDATE PROFILE PHOTO
  // ==========================================

  async updateAstrologerPhoto(
    id: number,
    photo_url: string
  ) {

    const result = await astroPool.query(
      `
      UPDATE astrologers
      SET profile_image = $1
      WHERE id = $2
      RETURNING *
      `,
      [
        photo_url,
        id
      ]
    );

    return result.rows[0];
  }

  // ==========================================
  // 13. CHANGE ASTROLOGER LEVEL
  // ==========================================

  async updateAstrologerLevel(
    id: number,
    level: string
  ) {

    const result = await astroPool.query(
      `
      UPDATE astrologers
      SET level = $1
      WHERE id = $2
      RETURNING *
      `,
      [
        level,
        id
      ]
    );

    return result.rows[0];
  }

  // ==========================================
  // 14. EDIT PAYOUT SLAB
  // ==========================================

  async updateAstrologerPayout(
    id: number,
    payout_per_min: number
  ) {

    const result = await astroPool.query(
      `
      UPDATE astrologers
      SET payout_per_min = $1
      WHERE id = $2
      RETURNING *
      `,
      [
        payout_per_min,
        id
      ]
    );

    return result.rows[0];
  }

  // ==========================================
  // 15. REQUEST MORE INFORMATION
  // ==========================================

  async requestApplicantMoreInfo(
    id: number,
    reason: string
  ) {

    const result = await astroPool.query(
      `
      INSERT INTO applicant_info_requests (
        astrologer_id,
        reason
      )
      VALUES ($1,$2)
      RETURNING *
      `,
      [
        id,
        reason
      ]
    );

    return result.rows[0];
  }

}