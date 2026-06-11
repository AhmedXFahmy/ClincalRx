using System;
using System.IO;
using UglyToad.PdfPig;

namespace PdfExtractor
{
    class Program
    {
        static void Main(string[] args)
        {
            var pdfPath = @"guidance.pdf";
            var outputPath = "output.txt";
            
            try
            {
                using (var document = PdfDocument.Open(pdfPath))
                {
                    using (var writer = new StreamWriter(outputPath))
                    {
                        foreach (var page in document.GetPages())
                        {
                            writer.WriteLine($"--- Page {page.Number} ---");
                            writer.WriteLine(page.Text);
                            writer.WriteLine();
                        }
                    }
                }
                Console.WriteLine("Extraction complete.");
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error: {ex.Message}");
            }
        }
    }
}
