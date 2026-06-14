// Simple and lightweight text splitter mirroring LangChain's RecursiveCharacterTextSplitter
export const splitText = (text, chunkSize = 1500, chunkOverlap = 200) => {
  if (!text) return [];
  
  const chunks = [];
  let startIndex = 0;
  
  while (startIndex < text.length) {
    let endIndex = startIndex + chunkSize;
    
    // Attempt to align chunk boundary on space/newline
    if (endIndex < text.length) {
      const lastSpace = text.lastIndexOf(' ', endIndex);
      const lastNewline = text.lastIndexOf('\n', endIndex);
      const idealBoundary = Math.max(lastSpace, lastNewline);
      
      if (idealBoundary > startIndex + (chunkSize / 2)) {
        endIndex = idealBoundary;
      }
    }
    
    const chunk = text.slice(startIndex, endIndex).trim();
    if (chunk) {
      chunks.push(chunk);
    }
    
    startIndex = endIndex - chunkOverlap;
    if (startIndex >= text.length || chunkOverlap >= chunkSize) {
      break;
    }
  }
  
  return chunks;
};
