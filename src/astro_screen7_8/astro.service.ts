import { AstroRepository } from './astro.repository';

export class AstroService {
  private repo = new AstroRepository();

  async addAstrologer(payload: any) {
    return await this.repo.createAstrologer(payload);
  }

  async getAllAstrologers(status?: string, search?: string) {
    return await this.repo.findAll(status, search);
  }

  async getAstrologerDetails(id: number) {
    const astro = await this.repo.findById(id);
    if (!astro) throw new Error('Astrologer not found');
    return astro;
  }

  async promoteAstrologer(id: number) {
    return await this.repo.promote(id);
  }

  async suspendAstrologer(id: number) {
    return await this.repo.suspend(id);
  }

  async removeAstrologer(id: number) {
    return await this.repo.deleteById(id);
  }

  // ================= APPLICANT REVIEW =================
  async getApplicantWithDocs(id: number) {
    const astro = await this.repo.findById(id);
    if (!astro) throw new Error('Applicant not found');
    const documents = await this.repo.findDocumentsByAstroId(id);
    return { applicant: astro, documents };
  }

  async verifyDocument(docId: number, status: 'Verified' | 'Rejected') {
    return await this.repo.updateDocumentStatus(docId, status);
  }

  async reviewDecision(id: number, decisionData: any) {
    return await this.repo.updateApplicantDecision(id, decisionData);
  }

  // ================= RANKING =================
  async getRankingDashboard(tab: string = 'priority') {
    return await this.repo.getRankingData(tab);
  }

  async updateRankingWeights(weights: any) {
    const total =
      Number(weights.rating_weight) +
      Number(weights.avg_min_weight) +
      Number(weights.calls_weight) +
      Number(weights.repeat_weight);

    if (total !== 100) {
      throw new Error('Total weights must equal 100%');
    }
    return await this.repo.saveWeightsAndRecalculate(weights);
  }
}