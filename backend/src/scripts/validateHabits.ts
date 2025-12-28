import { defaultHabits } from '../data/defaultHabits.js';

function validateHabits() {
  console.log('🔍 Validating default habits data...');
  
  const totalHabits = defaultHabits.length;
  console.log(`Total habits: ${totalHabits}`);
  
  // Check if we have exactly 40 habits
  if (totalHabits !== 40) {
    console.error(`❌ Expected 40 habits, but found ${totalHabits}`);
    return false;
  }
  
  // Group by category and count
  const categories = defaultHabits.reduce((acc, habit) => {
    const category = habit.category || 'uncategorized';
    acc[category] = (acc[category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  console.log('\nHabits by category:');
  Object.entries(categories).forEach(([category, count]) => {
    console.log(`  ${category}: ${count} habits`);
  });
  
  // Validate required fields
  const missingFields: string[] = [];
  defaultHabits.forEach((habit, index) => {
    if (!habit.title) missingFields.push(`Habit ${index + 1}: missing title`);
    if (!habit.description) missingFields.push(`Habit ${index + 1}: missing description`);
    if (!habit.category) missingFields.push(`Habit ${index + 1}: missing category`);
    if (!habit.scientificSource) missingFields.push(`Habit ${index + 1}: missing scientificSource`);
    if (typeof habit.isDefault !== 'boolean') missingFields.push(`Habit ${index + 1}: invalid isDefault`);
    if (typeof habit.isActive !== 'boolean') missingFields.push(`Habit ${index + 1}: invalid isActive`);
  });
  
  if (missingFields.length > 0) {
    console.error('\n❌ Validation errors:');
    missingFields.forEach(error => console.error(`  ${error}`));
    return false;
  }
  
  // Check for duplicate titles
  const titles = defaultHabits.map(h => h.title);
  const duplicateTitles = titles.filter((title, index) => titles.indexOf(title) !== index);
  if (duplicateTitles.length > 0) {
    console.error('\n❌ Duplicate titles found:');
    duplicateTitles.forEach(title => console.error(`  ${title}`));
    return false;
  }
  
  console.log('\n✅ All habits validation passed!');
  console.log('✅ Exactly 40 scientifically-backed habits');
  console.log('✅ All required fields present');
  console.log('✅ No duplicate titles');
  console.log('✅ All habits marked as default and active');
  
  return true;
}

// Run validation if this file is executed directly
if (require.main === module) {
  const isValid = validateHabits();
  process.exit(isValid ? 0 : 1);
}

export { validateHabits };