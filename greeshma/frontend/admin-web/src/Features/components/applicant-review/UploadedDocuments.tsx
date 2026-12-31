import type { ApplicantDocument, DocumentDecision } from '../../types/applicantReview.types'
import { Card } from '../Card'
import { DocumentCard } from './DocumentCard'

export interface UploadedDocumentsProps {
  documents: ApplicantDocument[]
  onDecide: (documentId: string, decision: DocumentDecision) => void
  disabled?: boolean
}

export function UploadedDocuments({ documents, onDecide, disabled = false }: UploadedDocumentsProps) {
  return (
    <Card as="section" title="Uploaded documents" className="ar-documents">
      {documents.length === 0 ? (
        <p className="ar-documents__empty">No documents uploaded yet.</p>
      ) : (
        <div className="ar-documents__list">
          {documents.map((document) => (
            <DocumentCard key={document.id} document={document} onDecide={onDecide} disabled={disabled} />
          ))}
        </div>
      )}
    </Card>
  )
}
