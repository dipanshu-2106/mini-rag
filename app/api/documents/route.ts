import { deleteDocument } from "../../../lib/pinecone";
export async function DELETE(request: Request) {
  const body = await request.json().catch(() => null);
  const docId = typeof body?.docId === "string" ? body.docId.trim() : "";
  if (!docId || docId.length > 200) {
    return Response.json({ error: "Invalid document id." }, { status: 400 });
  }
  try {
    await deleteDocument(docId);
    console.log(`delete docId=${docId}`);
    return Response.json({ deleted: true });
  } catch (error) {
    console.error("delete failed", error);
    return Response.json({ error: "Could not delete the document. Check the server logs." }, { status: 500 });
  }
}