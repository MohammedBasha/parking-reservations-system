import { Zone } from '@/services/api';

interface ZoneCardProps {
  zone: Zone;
  isSelected: boolean;
  isDisabled: boolean;
  onSelect: () => void;
  visitorMode: boolean;
}

export default function ZoneCard({
  zone,
  isSelected,
  isDisabled,
  onSelect,
  visitorMode,
}: ZoneCardProps) {
  // Determine if special rate is active (for visual indicator)
  const isSpecialRateActive = zone.rateSpecial > zone.rateNormal;

  // Determine availability text based on visitor/subscriber mode
  const availabilityText = visitorMode
    ? `${zone.availableForVisitors} available for visitors`
    : `${zone.availableForSubscribers} available for subscribers`;

  // Determine card border color based on selection and disabled state
  const cardBorderClass = isSelected
    ? 'border-blue-500 border-2'
    : isDisabled
    ? 'border-gray-300'
    : 'border-gray-200 hover:border-blue-300';

  // Determine card background color based on disabled state
  const cardBgClass = isDisabled ? 'bg-gray-100' : 'bg-white';

  // Determine cursor style based on disabled state
  const cursorClass = isDisabled ? 'cursor-not-allowed' : 'cursor-pointer';

  return (
    <div
      className={`rounded-lg shadow-sm p-4 border ${cardBorderClass} ${cardBgClass} ${cursorClass} transition-colors`}
      onClick={isDisabled ? undefined : onSelect}
      role="button"
      tabIndex={isDisabled ? -1 : 0}
      aria-disabled={isDisabled}
    >
      <div className="flex justify-between items-start mb-2">
        <h3 className="text-lg font-semibold">{zone.name}</h3>
        <div className="flex items-center">
          {!zone.open && (
            <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded">
              Closed
            </span>
          )}
          {isSpecialRateActive && zone.open && (
            <span className="bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded ml-2">
              Special Rate
            </span>
          )}
        </div>
      </div>

      <div className="text-sm text-gray-600 mb-3">Category: {zone.categoryId.replace('cat_', '')}</div>

      <div className="grid grid-cols-2 gap-2 mb-3">
        <div>
          <div className="text-sm text-gray-500">Occupied</div>
          <div className="font-medium">{zone.occupied} / {zone.totalSlots}</div>
        </div>
        <div>
          <div className="text-sm text-gray-500">Free</div>
          <div className="font-medium">{zone.free}</div>
        </div>
        <div>
          <div className="text-sm text-gray-500">Reserved</div>
          <div className="font-medium">{zone.reserved}</div>
        </div>
        <div>
          <div className="text-sm text-gray-500">Available</div>
          <div className="font-medium">{visitorMode ? zone.availableForVisitors : zone.availableForSubscribers}</div>
        </div>
      </div>

      <div className="flex justify-between items-center">
        <div>
          <div className="text-sm font-medium">
            Rate: ${visitorMode ? zone.rateNormal : zone.rateSpecial} / hour
          </div>
          <div className="text-xs text-gray-500">{availabilityText}</div>
        </div>
        {isDisabled && (
          <div className="text-xs text-red-600">
            {!zone.open
              ? 'Zone closed'
              : visitorMode && zone.availableForVisitors <= 0
              ? 'No visitor slots'
              : ''}
          </div>
        )}
      </div>
    </div>
  );
}