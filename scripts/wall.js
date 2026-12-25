class Wall {
  constructor(x, y, width, height, restitution = 1) {
    this.position = new Vec2(x, y);
    this.height = height;
    this.width = width;
    this.restitution = restitution;
  }

  draw(ctx, color) {
    ctx.fillStyle = color;
    ctx.fillRect(this.position.x, this.position.y, this.width, this.height);
  }

  closestPoint(circle) {
    return new Vec2(
      Math.max(
        this.position.x,
        Math.min(this.position.x + this.width, circle.position.x),
      ),
      Math.max(
        this.position.y,
        Math.min(this.position.y + this.height, circle.position.y),
      ),
    );
  }

  checkCollision(circle) {
    const closest = this.closestPoint(circle);

    const difference = circle.position.subtract(closest);
    const distanceSquared = difference.lengthSquared();

    if (distanceSquared > circle.radius * circle.radius) {
      return { collided: false };
    }

    if (distanceSquared === 0) {
      const distances = {
        left: circle.position.x - this.position.x,
        right: this.position.x + this.width - circle.position.x,
        top: circle.position.y - this.position.y,
        bottom: this.position.y + this.height - circle.position.y,
      };

      const nearest = Math.min(...Object.values(distances));

      let normal;

      if (nearest === distances.left) {
        normal = new Vec2(-1, 0);
      } else if (nearest === distances.right) {
        normal = new Vec2(1, 0);
      } else if (nearest === distances.top) {
        normal = new Vec2(0, -1);
      } else {
        normal = new Vec2(0, 1);
      }

      return {
        collided: true,
        normal,
        penetration: circle.radius + nearest,
      };
    }

    const normal = difference.normalize();
    const penetration = circle.radius - Math.sqrt(distanceSquared);

    return {
      collided: true,
      normal,
      penetration,
    };
  }

  reverseCollision(circle) {
    const collision = this.checkCollision(circle);
    if (collision.collided) {
      circle.position = circle.position.add(
        collision.normal.scale(collision.penetration),
      );

      const dot = circle.velocity.dot(collision.normal);

      if (dot < 0) {
        circle.velocity = circle.velocity.subtract(
          collision.normal.scale(dot * (1 + this.restitution)),
        );
      }
    }
  }
}
