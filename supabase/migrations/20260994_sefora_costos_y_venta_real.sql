ALTER TABLE products
  ADD COLUMN IF NOT EXISTS costo_sefora numeric,
  ADD COLUMN IF NOT EXISTS venta_real numeric,
  ADD COLUMN IF NOT EXISTS costo_envio_real numeric,
  ADD COLUMN IF NOT EXISTS canal_venta_real text;

COMMENT ON COLUMN products.costo_sefora IS 'Costo real por unidad que Séfora le cobra a Natalia (cargado a partir de Stock_Sefora_Lenceria_version_1.xlsb_2.xlsx). Solo aplica a productos marca=Séfora Lencería.';
COMMENT ON COLUMN products.venta_real IS 'Precio real de venta si difiere del precio_venta de catálogo (ej. se vendió por otro canal a otro precio).';
COMMENT ON COLUMN products.costo_envio_real IS 'Costo de envío real pagado por esa venta puntual (ej. DAC, cadete).';
COMMENT ON COLUMN products.canal_venta_real IS 'Dónde se vendió realmente si no fue por moone.com.uy (ej. sefora-web, local, whatsapp).';
