import type { Crop } from './crops'
import { CropIcon } from './CropIcon'
import { photosOf, photoUrl } from './forage'

/** A round picture of the plant: its photo, or a drawing where there is none. */
export function PlantPic({ crop, size = 40 }: { crop: Crop; size?: number }) {
  const photo = photosOf(crop.key)[0]
  return <span className="pic" style={{ width: size, height: size }}>
    {photo ? <img src={photoUrl(photo)} alt="" loading="lazy" /> : <CropIcon crop={crop} size={size * 0.66} />}</span>
}
