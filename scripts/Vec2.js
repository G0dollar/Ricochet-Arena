class Vec2 {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }

  add(other) {
    return new Vec2(this.x + other.x, this.y + other.y);
  }

  subtract(other) {
    return new Vec2(this.x - other.x, this.y - other.y);
  }

  scale(val) {
    return new Vec2(this.x * val, this.y * val);
  }

  toString() {
    return `(${this.x}, ${this.y})`;
  }

  length() {
    return Math.sqrt(this.lengthSquared());
  }

  distance(other) {
    return this.subtract(other).length();
  }

  normalize() {
    const magnitude = this.length();
    return magnitude === 0 ? new Vec2() : this.scale(1 / magnitude);
  }

  lengthSquared() {
    return this.dot(this);
  }

  dot(other) {
    return this.x * other.x + this.y * other.y;
  }
}
