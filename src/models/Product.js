import mongoose from "mongoose";

const productSchema = mongoose.Schema({
    title:{
        type:String,
        required:[true, 'Product title is required'],
        trim:true,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      index: true,
    },
    description:{
        type:String,
        required:[true, 'Product discripription is required'],
    },
    price:{
        type:Number,
        required:[true, 'Price is required'],
        min:[0, 'price cannot be negative'],
    },
    discountPrice: {
      type: Number,
      default: 0,
      validate: {
        validator: function (value) {
          // Discount price cannot be higher than regular price
          return value <= this.price;
        },
        message: "Discount price cannot be higher than regular price",
      },
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Product category is required"],
    },
    stock: {
      type: Number,
      required: [true, "Product stock is required"],
      min: [0, "Stock cannot be negative"],
      default: 0,
    },
    images: [
      {
        url: { type: String, required: true },
        publicId: { type: String }, // To delete when we use Cloudinary 
      },
    ],
    sku: {
      type: String,
      unique: true,
      trim: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    ratingsAverage: {
      type: Number,
      default: 0,
      min: [0, "Rating cannot be below 0"],
      max: [5, "Rating cannot be above 5"],
      set: (val) => Math.round(val * 10) / 10, // To round 4.6666 -> 4.7
    },
    ratingsQuantity: {
      type: Number,
      default: 0,
    },
},
{
    timestamps:true
})

productSchema.index({category:1})

const Prodct = mongoose.model('Product',productSchema)
export default Prodct;