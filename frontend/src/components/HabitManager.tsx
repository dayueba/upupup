import { useState } from 'react';
import { Habit } from '../types/habit';
import { useHabitStore } from '../store';
import './HabitManager.css';

interface HabitManagerProps {
  habits: Habit[];
}

interface HabitFormData {
  title: string;
  description: string;
  category: string;
  scientificSource?: string;
}

export function HabitManager({ habits }: HabitManagerProps) {
  const { createHabit, updateHabit, deleteHabit, isLoading, error } = useHabitStore();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [formData, setFormData] = useState<HabitFormData>({
    title: '',
    description: '',
    category: '',
    scientificSource: ''
  });

  // Separate default and custom habits
  const defaultHabits = habits.filter(h => h.isDefault);
  const customHabits = habits.filter(h => !h.isDefault);

  const handleCreateHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.description.trim()) return;

    try {
      await createHabit({
        ...formData,
        isDefault: false,
        isActive: true
      });
      
      // Reset form
      setFormData({
        title: '',
        description: '',
        category: '',
        scientificSource: ''
      });
      setShowCreateForm(false);
    } catch (error) {
      console.error('Failed to create habit:', error);
    }
  };

  const handleEditHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingHabit || !formData.title.trim() || !formData.description.trim()) return;

    try {
      await updateHabit(editingHabit.id, formData);
      setEditingHabit(null);
      setFormData({
        title: '',
        description: '',
        category: '',
        scientificSource: ''
      });
    } catch (error) {
      console.error('Failed to update habit:', error);
    }
  };

  const handleToggleActive = async (habit: Habit) => {
    try {
      await updateHabit(habit.id, { isActive: !habit.isActive });
    } catch (error) {
      console.error('Failed to toggle habit status:', error);
    }
  };

  const handleDeleteHabit = async (habit: Habit) => {
    if (!confirm(`Are you sure you want to delete "${habit.title}"?`)) return;
    
    try {
      await deleteHabit(habit.id);
    } catch (error) {
      console.error('Failed to delete habit:', error);
    }
  };

  const startEditing = (habit: Habit) => {
    setEditingHabit(habit);
    setFormData({
      title: habit.title,
      description: habit.description,
      category: habit.category,
      scientificSource: habit.scientificSource || ''
    });
    setShowCreateForm(false);
  };

  const cancelEditing = () => {
    setEditingHabit(null);
    setFormData({
      title: '',
      description: '',
      category: '',
      scientificSource: ''
    });
  };

  const startCreating = () => {
    setShowCreateForm(true);
    setEditingHabit(null);
    setFormData({
      title: '',
      description: '',
      category: '',
      scientificSource: ''
    });
  };

  return (
    <div className="habit-manager">
      <div className="manager-header">
        <h2>Manage Habits</h2>
        <p>Enable, disable, or create custom habits to personalize your daily routine.</p>
      </div>

      {error && (
        <div className="error-message">
          <p>Error: {error}</p>
        </div>
      )}

      {/* Create/Edit Form */}
      {(showCreateForm || editingHabit) && (
        <div className="habit-form-container">
          <form 
            className="habit-form" 
            onSubmit={editingHabit ? handleEditHabit : handleCreateHabit}
          >
            <h3>{editingHabit ? 'Edit Habit' : 'Create New Habit'}</h3>
            
            <div className="form-group">
              <label htmlFor="title">Title *</label>
              <input
                id="title"
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Enter habit title"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="description">Description *</label>
              <textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe this habit and its benefits"
                rows={3}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              >
                <option value="">Select a category</option>
                <option value="Health">Health</option>
                <option value="Fitness">Fitness</option>
                <option value="Mindfulness">Mindfulness</option>
                <option value="Productivity">Productivity</option>
                <option value="Learning">Learning</option>
                <option value="Social">Social</option>
                <option value="Creativity">Creativity</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="scientificSource">Scientific Source (Optional)</label>
              <input
                id="scientificSource"
                type="text"
                value={formData.scientificSource}
                onChange={(e) => setFormData({ ...formData, scientificSource: e.target.value })}
                placeholder="Link to research or scientific backing"
              />
            </div>

            <div className="form-actions">
              <button type="submit" disabled={isLoading}>
                {isLoading ? 'Saving...' : (editingHabit ? 'Update Habit' : 'Create Habit')}
              </button>
              <button 
                type="button" 
                onClick={editingHabit ? cancelEditing : () => setShowCreateForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Button */}
      {!showCreateForm && !editingHabit && (
        <div className="create-section">
          <button className="create-btn" onClick={startCreating}>
            + Create Custom Habit
          </button>
        </div>
      )}

      {/* Default Habits Section */}
      <div className="habits-section">
        <h3>Default Habits ({defaultHabits.length})</h3>
        <p className="section-description">
          Science-backed habits you can enable or disable for your daily routine.
        </p>
        
        {defaultHabits.length === 0 ? (
          <div className="empty-state">
            <p>No default habits available.</p>
          </div>
        ) : (
          <div className="habits-grid">
            {defaultHabits.map(habit => (
              <div key={habit.id} className={`habit-card ${habit.isActive ? 'active' : 'inactive'}`}>
                <div className="habit-card-header">
                  <h4 className="habit-card-title">{habit.title}</h4>
                  <div className="habit-toggle">
                    <label className="toggle-switch">
                      <input
                        type="checkbox"
                        checked={habit.isActive}
                        onChange={() => handleToggleActive(habit)}
                        disabled={isLoading}
                      />
                      <span className="toggle-slider"></span>
                    </label>
                  </div>
                </div>
                
                <p className="habit-card-description">{habit.description}</p>
                
                <div className="habit-card-meta">
                  <span className="habit-category">{habit.category}</span>
                  {habit.scientificSource && (
                    <a 
                      href={habit.scientificSource} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="scientific-link"
                    >
                      📚 Source
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Custom Habits Section */}
      <div className="habits-section">
        <h3>Custom Habits ({customHabits.length})</h3>
        <p className="section-description">
          Your personalized habits that you've created.
        </p>
        
        {customHabits.length === 0 ? (
          <div className="empty-state">
            <p>No custom habits yet. Create your first custom habit above!</p>
          </div>
        ) : (
          <div className="habits-grid">
            {customHabits.map(habit => (
              <div key={habit.id} className={`habit-card ${habit.isActive ? 'active' : 'inactive'}`}>
                <div className="habit-card-header">
                  <h4 className="habit-card-title">{habit.title}</h4>
                  <div className="habit-actions">
                    <div className="habit-toggle">
                      <label className="toggle-switch">
                        <input
                          type="checkbox"
                          checked={habit.isActive}
                          onChange={() => handleToggleActive(habit)}
                          disabled={isLoading}
                        />
                        <span className="toggle-slider"></span>
                      </label>
                    </div>
                    <button 
                      className="edit-btn"
                      onClick={() => startEditing(habit)}
                      disabled={isLoading}
                      title="Edit habit"
                    >
                      ✏️
                    </button>
                    <button 
                      className="delete-btn"
                      onClick={() => handleDeleteHabit(habit)}
                      disabled={isLoading}
                      title="Delete habit"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
                
                <p className="habit-card-description">{habit.description}</p>
                
                <div className="habit-card-meta">
                  <span className="habit-category">{habit.category}</span>
                  {habit.scientificSource && (
                    <a 
                      href={habit.scientificSource} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="scientific-link"
                    >
                      📚 Source
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}