-- Add terrain_points table for point cloud terrain rendering
-- This stores pre-generated elevation points for each resort

CREATE TABLE IF NOT EXISTS terrain_points (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resort_id uuid NOT NULL REFERENCES resorts(id) ON DELETE CASCADE,
  coordinates jsonb NOT NULL, -- array of [lng, lat, elevation] points
  density integer NOT NULL, -- points per km² (e.g., 100)
  bounds jsonb NOT NULL, -- {minLat, maxLat, minLng, maxLng}
  point_count integer NOT NULL, -- total number of points
  min_elevation real, -- minimum elevation in meters
  max_elevation real, -- maximum elevation in meters
  generated_at timestamp with time zone DEFAULT now(),
  UNIQUE(resort_id, density)
);

-- Add index for faster lookups by resort
CREATE INDEX IF NOT EXISTS terrain_points_resort_id_idx ON terrain_points(resort_id);

-- Add RLS policies
ALTER TABLE terrain_points ENABLE ROW LEVEL SECURITY;

-- Allow public read access (terrain is public data)
CREATE POLICY "Allow public read access to terrain points"
  ON terrain_points FOR SELECT
  USING (true);

-- Allow authenticated users to insert/update (for generation scripts)
CREATE POLICY "Allow authenticated users to manage terrain points"
  ON terrain_points FOR ALL
  USING (auth.role() = 'authenticated');

-- Allow service role full access
CREATE POLICY "Allow service role full access to terrain points"
  ON terrain_points FOR ALL
  USING (auth.jwt()->>'role' = 'service_role');

-- Add comment
COMMENT ON TABLE terrain_points IS 'Pre-generated elevation points for point cloud terrain rendering';




