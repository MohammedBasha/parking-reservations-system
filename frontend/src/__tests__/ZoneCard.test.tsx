import { render, screen, fireEvent } from '@testing-library/react';
import ZoneCard from '../components/ZoneCard';

describe('ZoneCard Component', () => {
  const mockZone = {
    id: 'zone_a',
    name: 'Zone A',
    categoryId: 'cat_premium',
    gateIds: ['gate_1'],
    totalSlots: 100,
    occupied: 60,
    free: 40,
    reserved: 15,
    availableForVisitors: 25,
    availableForSubscribers: 40,
    rateNormal: 5.0,
    rateSpecial: 8.0,
    open: true
  };

  const mockOnSelect = jest.fn();

  test('renders zone information correctly', () => {
    render(
      <ZoneCard
        zone={mockZone}
        isSelected={false}
        isDisabled={false}
        onSelect={mockOnSelect}
        visitorMode={true}
      />
    );

    expect(screen.getByText('Zone A')).toBeInTheDocument();
    expect(screen.getByText(/premium/i)).toBeInTheDocument();
    expect(screen.getByText('60 / 100')).toBeInTheDocument();
    expect(screen.getByText('40')).toBeInTheDocument();
    expect(screen.getByText('15')).toBeInTheDocument();
    expect(screen.getByText('25')).toBeInTheDocument();
    expect(screen.getByText(/\$5/)).toBeInTheDocument();
  });

  test('calls onSelect when clicked and not disabled', () => {
    render(
      <ZoneCard
        zone={mockZone}
        isSelected={false}
        isDisabled={false}
        onSelect={mockOnSelect}
        visitorMode={true}
      />
    );

    fireEvent.click(screen.getByRole('button'));
    expect(mockOnSelect).toHaveBeenCalledTimes(1);
  });

  test('does not call onSelect when clicked and disabled', () => {
    render(
      <ZoneCard
        zone={mockZone}
        isSelected={false}
        isDisabled={true}
        onSelect={mockOnSelect}
        visitorMode={true}
      />
    );

    fireEvent.click(screen.getByRole('button'));
    expect(mockOnSelect).not.toHaveBeenCalled();
  });

  test('shows closed status when zone is closed', () => {
    const closedZone = { ...mockZone, open: false };
    render(
      <ZoneCard
        zone={closedZone}
        isSelected={false}
        isDisabled={true}
        onSelect={mockOnSelect}
        visitorMode={true}
      />
    );

    expect(screen.getByText('Closed')).toBeInTheDocument();
  });

  test('shows special rate indicator when special rate is active', () => {
    const specialRateZone = { ...mockZone, rateSpecial: 10.0 }; // Higher than normal rate
    render(
      <ZoneCard
        zone={specialRateZone}
        isSelected={false}
        isDisabled={false}
        onSelect={mockOnSelect}
        visitorMode={true}
      />
    );

    expect(screen.getByText('Special Rate')).toBeInTheDocument();
  });

  test('shows different rate based on visitor/subscriber mode', () => {
    // Test visitor mode
    const { rerender } = render(
      <ZoneCard
        zone={mockZone}
        isSelected={false}
        isDisabled={false}
        onSelect={mockOnSelect}
        visitorMode={true}
      />
    );

    expect(screen.getByText(/\$5/)).toBeInTheDocument();

    // Test subscriber mode
    rerender(
      <ZoneCard
        zone={mockZone}
        isSelected={false}
        isDisabled={false}
        onSelect={mockOnSelect}
        visitorMode={false}
      />
    );

    expect(screen.getByText(/\$8/)).toBeInTheDocument();
  });
});